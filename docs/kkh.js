// Author: kkh members
// Created: 2014-04-06
// Revised: 2026-12-18
//2025-07-30 kkh-Ver.2.0.0拗促音を小書きにする設定の追加。読み仮名変換、IVS削除変換の機能追加。

function gsub(str, key, val) {
  return str.split(key).join(val);
}

// for pc page
function del() {
    document.kkh.bef.value = "";
}

function toBeforeTextArea() {
    var str = document.kkh.aft.value;
    document.kkh.bef.value = str;
    document.kkh.aft.value = "";
}

function deleteIVS(str) {
    if (!str) return "";
    return str.replace(/[\u{E0100}-\u{E01EF}]/gu, "");
}

function deleteIVS2(){
    var str = document.kkh.bef.value;
    processedStr = deleteIVS(str);
    document.kkh.aft.value = processedStr;
    updateHtmlPreview()
}

function normalizeNFC() {
    var str = document.kkh.bef.value;
    var processedStr = str.normalize("NFC");
    document.kkh.aft.value = processedStr;
    updateHtmlPreview()
}

//新文章・舊文章の相互變換
function executeBasedOnCheckbox2(jisyo1, jisyo2, jisyo3, flag) {
    var small_kana = document.forms.kkh.small_kana_yes.checked;
    if (small_kana === true) {//捨假名がオンのとき
        if (flag === 0) {//新から舊
            return replaceStrings3(jisyo1, jisyo2, jisyo3, flag);
        } else if (flag === 1) {//舊から新
            return replaceStrings3(jisyo1, jisyo2, jisyo3, flag);
        }
    } else {//捨假名がオフのとき
        if (flag === 0) {//新から舊
            return replaceStrings2(jisyo2, jisyo3, flag);
        } else if (flag === 1) {//舊から新
            return replaceStrings2(jisyo1, jisyo2, flag);
        }
    }
}

//新假名・舊假名の相互變換
function executeBasedOnCheckbox(jisyo1, jisyo2, flag) {
    var small_kana = document.forms.kkh.small_kana_yes.checked;
    if (small_kana === true) {//捨假名がオンのとき
        if (flag === 0) {//新から舊
            return replaceStrings2(jisyo1, jisyo2, flag);
        } else if (flag === 1) {//舊から新
            return replaceStrings2(jisyo1, jisyo2, flag);
        }
    } else {//捨假名がオフのとき
        if (flag === 0) {//新から舊
            return replaceStrings1(jisyo2, flag);
        } else if (flag === 1) {//舊から新
            return replaceStrings1(jisyo1, flag);
        }
    }
}

function hasPosTaggedRules(dicts) {
    //辭書が不正の時、false
    if (!Array.isArray(dicts)) return false;
    // 辭書の数だけ處理を繰返す
    for (var d = 0; d < dicts.length; d++) {
        var jisyo = dicts[d];
        // 若し、辭書が配列でないなら、スキップ。
        if (!Array.isArray(jisyo)) continue;
        // 現在の辭書中の要素の数だけ處理を繰返す
        for (var i = 0; i < jisyo.length; i++) {
            if (getPosCondition(jisyo[i]) !== null) return true;
        }
    }
    return false;
}

// 品詞タグの有無を判定する
function getPosCondition(rule) {
    // 要素が配列でない、品詞（rule[2]）が配列でなければnull
    if (!Array.isArray(rule) || !Array.isArray(rule[2])) {
        return null;
    }
    const pos = typeof rule[2][0] === "string" && rule[2][0].length > 0 ? rule[2][0] : null;
    const detail1 = typeof rule[2][1] === "string" && rule[2][1].length > 0 ? rule[2][1] : null;
    if (!pos && !detail1) {
        return null;
    }
    return { pos, detail1 };
}

// 形態素解析結果を控える
function analyzeTokensForReplace(str, callback) {
    initKuromoji(function(t) {
        const tokens = t.tokenize(str);

        const cells = Array.from(
            { length: str.length },
            () => ({
                tokenId: null,
                pos: null,
                detail1: null
            })
        );

        const analyzed = [];
        let cursor = 0;

        tokens.forEach(function(tok, id) {
            const surface = tok.surface_form;

            if (!surface) return;

            const start = str.indexOf(surface, cursor);

            if (start < 0) return;

            const end = start + surface.length;

            const meta = {
                tokenId: id,
                pos: tok.pos,
                detail1: tok.pos_detail_1
            };

            for (let i = start; i < end; i++) {
                cells[i] = meta;
            }

            analyzed.push({
                id: id,
                original: surface,
                start: start,
                end: end,
                pos: tok.pos,
                posDetail1: tok.pos_detail_1
            });

            cursor = end;
        });

        callback({
            text: str,
            cells: cells,
            tokens: analyzed
        });
    });
}

// 品詞タグ付きルールを現在の文字列へ適用する
function applyPosTaggedRule(currentStr, rule, tokens, parsedSurfaceOverride) {
    const src = rule[0];//置換元文字列引数
    const dst = rule[1];//置換先文字列引数
    const cond = getPosCondition(rule);//品詞情報引数
    //品詞條件がないor置換元文字列がないor置換元・先が文字列ではないとき
    if (!cond || typeof src !== "string" || src.length === 0 || typeof dst !== "string") {
        return currentStr;//現在の文字列を返す
    }
    //解析結果が配列ではない、又たは要素が無い
    if (!Array.isArray(tokens) || tokens.length === 0) {
        return currentStr;//現在の文字列を返す
    }
    //parsedSurfaceOverrideが文字列で且つ空文字ではないときTrue
    const parsedSurface = (typeof parsedSurfaceOverride === "string" && parsedSurfaceOverride.length > 0)
        ? parsedSurfaceOverride
        : src;

    const matchedIndices = createTrackedText(tokens, parsedSurface, cond);

    return replaceTracked(currentStr, src, dst, matchedIndices);
}

//置換關數
function replaceTracked(state, src, dst, cond = null) {
    if (typeof src !== "string" || !src.length ||
        typeof dst !== "string") {
        return state;
    }

    const text = state.text;
    const old = state.cells;

    if (!text.includes(src)) return state;

    const result = [];
    const cells = [];

    let cursor = 0;
    let searchFrom = 0;
    let found;

    while ((found = text.indexOf(src, searchFrom)) !== -1) {
        const end = found + src.length;
        const first = old[found];

        const sameToken =
            first.tokenId !== null &&
            old.slice(found, end).every(
                c => c.tokenId === first.tokenId
            );

        const fullToken =
            sameToken &&
            (
                found === 0 ||
                old[found - 1].tokenId !== first.tokenId
            ) &&
            (
                end === old.length ||
                old[end].tokenId !== first.tokenId
            );

        const permitted =
            !cond ||
            (
                fullToken &&
                (!cond.pos || first.pos === cond.pos) &&
                (!cond.detail1 || first.detail1 === cond.detail1)
            );

        if (permitted) {
            result.push(text.slice(cursor, found));
            result.push(dst);

            cells.push(...old.slice(cursor, found));

            const unknownMeta = {
                tokenId: null,
                pos: null,
                detail1: null
            };
            
            if (sameToken) {
                // 同じ形態素内なら、従来通り品詞情報を引き継ぐ
                for (let i = 0; i < dst.length; i++) {
                    cells.push(first);
                }
            } else {
                // 複数形態素を跨ぐ場合
                // 先頭から一致する文字の品詞情報を維持
                let prefixLength = 0;
                
                while (
                    prefixLength < src.length &&
                    prefixLength < dst.length &&
                    src[prefixLength] === dst[prefixLength]
                ) {
                    cells.push(old[found + prefixLength]);
                    prefixLength++;
                }
                
                // 残りは品詞情報なし
                for (let i = prefixLength; i < dst.length; i++) {
                    cells.push(unknownMeta);
                }
            }

            cursor = end;
        }

        searchFrom = end;
    }

    result.push(text.slice(cursor));
    cells.push(...old.slice(cursor));

    return {
        text: result.join(""),
        cells
    };
}

//解析結果を位置情報へ變換する
function createTrackedText(text, tokens) {
    const cells = text.split("").map(() => ({
        tokenId: null,
        pos: null,
        detail1: null
    }));

    let cursor = 0;

    tokens.forEach((tok, id) => {
        const surface = tok.surface_form;
        if (!surface) return;

        const start = text.indexOf(surface, cursor);
        if (start < 0) return;

        const end = start + surface.length;

        for (let i = start; i < end; i++) {
            cells[i] = {
                tokenId: id,
                pos: tok.pos,
                detail1: tok.pos_detail_1
            };
        }

        cursor = end;
    });

    return { text, cells };
}

// 共通の置換プログラム
function replaceStrings(dicts, flag) {
    let str = document.kkh.bef.value;
    
    // 文頭を改行直後として扱ふため先頭にLFを付加（辭書にLFが無いと變換できない語がある）
    str = "\n" + str;
    // IVSとNFCのチェックがONかどうか
    const del_ivs = document.forms.kkh.del_IVS_yes.checked;
    const norm_nfc = document.forms.kkh.norm_NFC_yes.checked;
    // norm_nfcチェックがONならNFC正規化
    if (norm_nfc) {
        str = str.normalize("NFC");
    }
    // del_ivsチェックがONならIVSを削除
    if (del_ivs) {
        str = deleteIVS(str);
    }

    const saved = [];// ルビ保護の配列

    // 新から舊
    if (flag === 0) {

        function runReplace(state) {

            // 既存のルビを保護
            state = protectRubyTracked(state, saved);// ルビの保護

            // 辭書を上から順に適用
            for (let d = 0; d < dicts.length; d++) {
                const jisyo = dicts[d];
                // 若し、辭書が配列でないなら、スキップ。
                if (!Array.isArray(jisyo)) continue;
                // 現在の辭書中の要素の数だけ處理を繰返す
                for (let i = 0; i < jisyo.length; i++) {
                    const rule = jisyo[i];
                    // 要素が配列でない、或るいは2未満のとき、スキップ。
                    if (!Array.isArray(rule) || rule.length < 2) {
                        continue;
                    }

                    const cond = getPosCondition(rule);

                    // 文字列と形態素情報を同時に更新
                    state = replaceRubyAware(
                        state,
                        rule,
                        saved
                    );

                    // 新しく生成されたルビを保護
                    state = protectRubyTracked(state, saved);// ルビの保護
                }
                // 一つの辭書の變換が終了したらb1ackl!stを削除
                state = replaceTracked(
                    state,
                    "b1ackl!st",
                    ""
                );
            }

            // 追跡状態から文字列を取り出す
            str = state.text;

            // ルビを復元
            str = restoreRuby(str, saved);

            // ブラックリスト識別子を削除
            str = str.replace(/b1ackl!st/g, "");

            // 追加した先頭のLFを削除
            if (str.startsWith("\n")) {
                str = str.slice(1);
            }

            document.kkh.aft.value = str;
            updateHtmlPreview();
        }// runReplace() の終り

        // 品詞條件付き辭書が存在する場合
        if (hasPosTaggedRules(dicts)) {
            analyzeTokensForReplace(str, function(state) {
                runReplace(state);
            });
        } else {

            // 形態素解析が不要な場合
            const state = {
                text: str,
                cells: Array.from(
                    { length: str.length },
                    () => ({
                        tokenId: null,
                        pos: null,
                        detail1: null
                    })
                )
            };

            runReplace(state);
        }

    } else if (flag === 1) {// 舊から新

        // 舊から新は從來通り單純變換
        for (let d = 0; d < dicts.length; d++) {
            const jisyo = dicts[d];

            if (!Array.isArray(jisyo)) continue;

            for (let i = 0; i < jisyo.length; i++) {
                const rule = jisyo[i];

                if (!Array.isArray(rule) || rule.length < 2) {
                    continue;
                }

                str = gsub(str, rule[1], rule[0]);
            }
        }

        str = str.replace(/b1ackl!st/g, "");// b1ackl!stを削除
        // 追加した先頭のLFを削除
        if (str.startsWith("\n")) {
            str = str.slice(1);
        }

        document.kkh.aft.value = str;
        updateHtmlPreview();//HTMLプレビュー更新
    }
}

// 新文章・舊文章の相互變換（捨假名ON）
function replaceStrings3(jisyo1, jisyo2, jisyo3, flag) {
    return replaceStrings([jisyo1, jisyo2, jisyo3], flag);
}

// 新文章・舊文章の相互變換（捨假名OFF）、新假名・舊假名の相互變換（捨假名ON）
function replaceStrings2(jisyo1, jisyo2, flag) {
    return replaceStrings([jisyo1, jisyo2], flag);
}

// 新假名・舊假名の相互變換（捨假名OFF）、新字體・舊字體の相互變換
function replaceStrings1(jisyo1, flag) {
    return replaceStrings([jisyo1], flag);
}

function protectRubyTracked(state, saved) {
    const regex = /｜[^《\n]+(《[^》\n]*》)/g;
    const matches = [...state.text.matchAll(regex)];

    // 後方から処理して位置のずれを防ぐ
    for (let i = matches.length - 1; i >= 0; i--) {
        const match = matches[i];

        // 《》部分だけを保護
        const ruby = match[1];

        // 《》が始まる位置
        const start =
            match.index + match[0].length - ruby.length;

        const end = start + ruby.length;

        const token = "\uE000" + saved.length + "\uE001";

        saved.push(ruby);

        // 本文の《》部分だけ置換
        state.text =
            state.text.slice(0, start) +
            token +
            state.text.slice(end);

        // トークンの形態素情報は持たせない
        const replacementCells = token.split("").map(() => ({
            tokenId: null,
            pos: null,
            detail1: null
        }));

        // 形態素位置情報も更新
        state.cells.splice(
            start,
            end - start,
            ...replacementCells
        );
    }

    return state;
}

function restoreRuby(str, saved) {
    for (let i = 0; i < saved.length; i++) {
        str = gsub(str, "\uE000" + i + "\uE001", saved[i]);
    }
    return str;
}

function replaceRubyAware(state, rule, saved) {
    const src = rule[0];
    const dst = rule[1];
    const cond = getPosCondition(rule);

    // ルビを含まない規則は従來通り
    if (!/｜[^《\n]+《[^》\n]*》/.test(src)) {
        return replaceTracked(state, src, dst, cond);
    }

    // 保護トークンを一時的に展開した文字列
    let expanded = state.text;

    for (let i = 0; i < saved.length; i++) {
        expanded = expanded.split(
            "\uE000" + i + "\uE001"
        ).join(saved[i]);
    }

    // 展開した文字列に一致するか確認
    if (!expanded.includes(src)) {
        return state;
    }

    // 一時展開した文字列に對應する追跡状態を作る
    let expandedState = {
        text: expanded,
        cells: []
    };

    let cursor = 0;

    for (let i = 0; i < state.text.length;) {
        const match = state.text.slice(i).match(
            /^\uE000(\d+)\uE001/
        );

        if (match) {
            const ruby = saved[Number(match[1])];

            for (let j = 0; j < ruby.length; j++) {
                expandedState.cells.push({
                    tokenId: null,
                    pos: null,
                    detail1: null
                });
            }

            i += match[0].length;
        } else {
            expandedState.cells.push(state.cells[i]);
            i++;
        }
    }

    // 展開した状態で辭書規則を適用
    expandedState = replaceTracked(
        expandedState,
        src,
        dst,
        cond
    );

    // 再びルビを保護
    expandedState = protectRubyTracked(
        expandedState,
        saved
    );

    return expandedState;
}

function dictElements() {
    var total = kanaArray.length + smallArray.length + kanjiArray.length + jiomArray.length;
    var kana_length = kanaArray.length + smallArray.length;
    document.write("<p>現時点での辞書の要素数は " + total +
                   "（仮名変換用:" + kana_length + 
                   " 漢字変換用:" + kanjiArray.length + 
                   " 読み仮名変換用:" + jiomArray.length + "）</p>");//要素数表示に読み仮名も追加
}

function readFileInLocal() {
    document.getElementById("ifile").addEventListener(
        "change",
        function(evt) {
            var file = evt.target.files[0];
            var reader = new FileReader();
            reader.readAsText(file, "UTF-8");
            reader.onload = function(e) {
                document.kkh.bef.value = reader.result;
            }},
        false);
}

function saveAfterStrings() {
    document.getElementById("ofile").addEventListener(
        "click",
        function () {
            var Stfings = document.kkh.aft.value;
            var blob = new Blob([Stfings], { type: "text/plain" });
            var dlAnchor = document.createElement("a");
            dlAnchor.href = URL.createObjectURL(blob);
            dlAnchor.download = "replaced.txt";
            dlAnchor.click();
            URL.revokeObjectURL(dlAnchor.href);
        },
        false);
}

// 現在表示されている「変換後の文章」が、テキストエリアかHTMLプレビューかを判定して返す。
function getActiveAfterElement() {
    var aftText = document.kkh.aft;
    var aftHtml = document.getElementById("aft_html_tab");

    if (aftHtml && aftHtml.style.display !== "none" && aftHtml.style.display !== "") {
        return aftHtml;
    }
    return aftText;
}

// 2 つの要素を同期的にスクロールさせる
function syncScroll(source, target) {
    if (!source || !target) return;

    var sourceMaxScroll = source.scrollHeight - source.clientHeight;
    var targetMaxScroll = target.scrollHeight - target.clientHeight;

    if (sourceMaxScroll <= 0 || targetMaxScroll <= 0) return;

    var scrollRatio = source.scrollTop / sourceMaxScroll;
    target.scrollTop = scrollRatio * targetMaxScroll;
}

function listenSyncScroll() {
    var bef = document.kkh.bef;
    var aftText = document.kkh.aft;
    var aftHtml = document.getElementById("aft_html_tab");

    bef.addEventListener("scroll", function() {
        syncScroll(bef, getActiveAfterElement());
    });

    aftText.addEventListener("scroll", function() {
        syncScroll(aftText, bef);
    });

    if (aftHtml) {
        aftHtml.addEventListener("scroll", function() {
            syncScroll(aftHtml, bef);
        });
    }
}

function aozoraToRuby(text) {
    if (!text) return "";

    let processedText = text.trim();

    const parentheses =
        document.getElementById("ruby_parentheses")?.checked ?? false;

    if (parentheses) {
        // 括弧によるルビ表示
        processedText = processedText.replace(
            /｜([^《\n]+)《([^》\n]+)》/g,
            '$1（$2）'
        );
    } else {
        // 従来のHTMLルビ表示
        processedText = processedText.replace(
            /｜([^《\n]+)《([^》\n]+)》/g,
            '<ruby>$1<rp>（</rp><rt>$2</rt><rp>）</rp></ruby>'
        );
    }

    return processedText;
}

function updateHtmlPreview() {
    const textTab = document.getElementById("aft_text_tab");
    const htmlTab = document.getElementById("aft_html_tab");
    const content = document.getElementById("aft_html_content");

    if (!textTab || !htmlTab || !content) return;

    // HTMLプレビュー表示中だけ更新したい場合（常時更新したい場合はこのif文を外す）
    if (htmlTab.style.display !== "none" && htmlTab.style.display !== "") {
        content.innerHTML = aozoraToRuby(textTab.value);
    }
}

function showAftTab(mode) {
    const textTab = document.getElementById("aft_text_tab");
    const htmlTab = document.getElementById("aft_html_tab");

    if (!textTab || !htmlTab) return;

    if (mode === "text") {
        htmlTab.style.display = "none";
        textTab.style.display = "inline-block";
    } else {
        textTab.style.display = "none";
        htmlTab.style.display = "block";
        updateHtmlPreview();
    }
}

function toggleAftTab() {
    const htmlTab = document.getElementById("aft_html_tab");
    const toggleBtn = document.getElementById("aft_toggle_btn");
    const isHtmlVisible = htmlTab && htmlTab.style.display === "block";

    if (isHtmlVisible) {
        showAftTab("text");
        if (toggleBtn) toggleBtn.value = "HTMLプレビュー";
    } else {
        showAftTab("html");
        if (toggleBtn) toggleBtn.value = "テキスト";
    }
}

let tokenizer = null;
let kuromojiLoading = false;
let kuromojiCallbacks = [];

//Kuromoji初期化
function initKuromoji(callback) {
    if (tokenizer) {
        callback(tokenizer);
        return;
    }

    kuromojiCallbacks.push(callback);

    if (kuromojiLoading) return;

    kuromojiLoading = true;

    kuromoji.builder({
        dicPath: "dict"
    }).build(function(err, t) {
        kuromojiLoading = false;

        const callbacks = kuromojiCallbacks;
        kuromojiCallbacks = [];

        if (err) {
            console.error("Kuromoji初期化エラー:", err);
            alert("形態素解析辞書の読み込みに失敗しました。");
            return;
        }

        tokenizer = t;

        callbacks.forEach(function(cb) {
            cb(tokenizer);
        });
    });
}

window.addEventListener("DOMContentLoaded", function() {
    if (typeof kuromoji !== "undefined") {
        initKuromoji(function() {
            // バックグラウンド初期化完了
        });
    }
});

//形態素解析
function testKuromoji() {
    initKuromoji(function(t) {
        const str = document.kkh.bef.value;
        const tokens = t.tokenize(str);

        let result = "";
        for (const token of tokens) {
            result += token.surface_form +
                      "【" +
                      token.pos +
                      "】【" +
                      token.pos_detail_1 +
                      "】\n";
        }

        document.kkh.aft.value = result;
        updateHtmlPreview()
    });
}