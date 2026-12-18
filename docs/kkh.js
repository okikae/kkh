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
            return replaceStrings(jisyo2, flag);
        } else if (flag === 1) {//舊から新
            return replaceStrings(jisyo1, flag);
        }
    }
}

// 新文章・舊文章の相互變換（捨假名ON）
function replaceStrings3(jisyo1, jisyo2, jisyo3, flag) {
    var str = document.kkh.bef.value;
    // 文頭を改行直後として扱ふため先頭にLFを付加（辭書にLFが無いと變換できない語がある）
    str = "\n" + str;
    //IVSとNFCのチェックがONかどうか
    var del_ivs = document.forms.kkh.del_IVS_yes.checked;
    var norm_nfc = document.forms.kkh.norm_NFC_yes.checked;
    if (norm_nfc) {
        str = str.normalize("NFC");
    }
    if (del_ivs) {
        str = deleteIVS(str);
    }

    var saved = [];//ルビ保護の配列

        if (flag == 0) {//新から舊
            str = protectRuby(str, saved);
        for (var i = 0; i < jisyo1.length; i++) {
            str = gsub(str, jisyo1[i][0], jisyo1[i][1]);
            str = protectRuby(str, saved);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        for (var i = 0; i < jisyo2.length; i++) {
            str = gsub(str, jisyo2[i][0], jisyo2[i][1]);
            str = protectRuby(str, saved);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        for (var i = 0; i < jisyo3.length; i++) {
            str = gsub(str, jisyo3[i][0], jisyo3[i][1]);
            str = protectRuby(str, saved);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        str = restoreRuby(str, saved);
    } else if (flag == 1) {//舊から新
        for (var i = 0; i < jisyo1.length; i++) {
            str = gsub(str, jisyo1[i][1], jisyo1[i][0]);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        for (var i = 0; i < jisyo2.length; i++) {
            str = gsub(str, jisyo2[i][1], jisyo2[i][0]);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        for (var i = 0; i < jisyo3.length; i++) {
            str = gsub(str, jisyo3[i][1], jisyo3[i][0]);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
    }
    // 追加した先頭のLFを削除
        if (str.charAt(0) === "\n") {
            str = str.substring(1);
        }

        document.kkh.aft.value = str;
        updateHtmlPreview();
}

// 新文章・舊文章の相互變換（捨假名OFF）、新假名・舊假名の相互變換（捨假名ON）
function replaceStrings2(jisyo1, jisyo2, flag) {
    var str = document.kkh.bef.value;
    // 文頭を改行直後として扱ふため先頭にLFを付加（辭書にLFが無いと變換できない語がある）
    str = "\n" + str;
    //IVSとNFCのチェックがONかどうか
    var del_ivs = document.forms.kkh.del_IVS_yes.checked;
    var norm_nfc = document.forms.kkh.norm_NFC_yes.checked;
    if (norm_nfc) {
        str = str.normalize("NFC");
    }
    if (del_ivs) {
        str = deleteIVS(str);
    }

    var saved = [];//ルビ保護の配列

    if (flag == 0) {//新から舊
            str = protectRuby(str, saved);
        for (var i = 0; i < jisyo1.length; i++) {
            str = gsub(str, jisyo1[i][0], jisyo1[i][1]);
            str = protectRuby(str, saved);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        for (var i = 0; i < jisyo2.length; i++) {
            str = gsub(str, jisyo2[i][0], jisyo2[i][1]);
            str = protectRuby(str, saved);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        str = restoreRuby(str, saved);
    } else if (flag == 1) {//舊から新
        for (var i = 0; i < jisyo1.length; i++) {
            str = gsub(str, jisyo1[i][1], jisyo1[i][0]);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        for (var i = 0; i < jisyo2.length; i++) {
            str = gsub(str, jisyo2[i][1], jisyo2[i][0]);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
    }
    // 追加した先頭のLFを削除
        if (str.charAt(0) === "\n") {
            str = str.substring(1);
        }

        document.kkh.aft.value = str;
        updateHtmlPreview();
}

// 新假名・舊假名の相互變換（捨假名OFF）、新字體・舊字體の相互變換
function replaceStrings(jisyo1, flag) {
    var str = document.kkh.bef.value;
    // 文頭を改行直後として扱ふため先頭にLFを付加（辭書にLFが無いと變換できない語がある）
    str = "\n" + str;
    //IVSとNFCのチェックがONかどうか
    var del_ivs = document.forms.kkh.del_IVS_yes.checked;
    var norm_nfc = document.forms.kkh.norm_NFC_yes.checked;
    if (norm_nfc) {
        str = str.normalize("NFC");
    }
    if (del_ivs) {
        str = deleteIVS(str);
    }

    var saved = [];//ルビ保護の配列

    if (flag == 0) {//新から舊
            str = protectRuby(str, saved);
        for (var i = 0; i < jisyo1.length; i++) {
            str = gsub(str, jisyo1[i][0], jisyo1[i][1]);
            str = protectRuby(str, saved);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
        str = restoreRuby(str, saved);
    } else if (flag == 1) {//舊から新
        for (var i = 0; i < jisyo1.length; i++) {
            str = gsub(str, jisyo1[i][1], jisyo1[i][0]);
        }
        str = str.replace(/b1ackl!st/g, "");//b1ackl!stを削除
    }
    // 追加した先頭のLFを削除
        if (str.charAt(0) === "\n") {
            str = str.substring(1);
        }

        document.kkh.aft.value = str;
        updateHtmlPreview();
}

function protectRuby(str, saved) {
    return str.replace(
        /｜[^《\n]+《[^》]*》/g,
        function(match) {
            const token = "\uE000" + saved.length + "\uE001";
            saved.push(match);
            return token;
        }
    );
}

function restoreRuby(str, saved) {
    for (let i = 0; i < saved.length; i++) {
        str = gsub(str, "\uE000" + i + "\uE001", saved[i]);
    }
    return str;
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

// 現在表示されている「変換後」の要素（テキストエリア または HTMLプレビュー）を返す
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

// for mobile page
function mDel() {
    document.kkh.tArea.value = "";
}

function mReplaceStrings2(jisyo1, jisyo2, flag) {
    var str = document.kkh.tArea.value;
    var del_ivs = document.forms.kkh.del_IVS_yes.checked;
    var norm_nfc = document.forms.kkh.norm_NFC_yes.checked;
    if (norm_nfc) {
        str = str.normalize("NFC");
    }
    if (del_ivs) {
        str = deleteIVS(str);
    }
    if (flag == 0) {
        for (var i = 0; i < jisyo1.length; i++) {
            str = gsub(str, jisyo1[i][0], jisyo1[i][1]);
        }
        for (var i = 0; i < jisyo2.length; i++) {
            str = gsub(str, jisyo2[i][0], jisyo2[i][1]);
        }
    } else if (flag == 1) {
        for (var i = 0; i < jisyo1.length; i++) {
            str = gsub(str, jisyo1[i][1], jisyo1[i][0]);
        }
        for (var i = 0; i < jisyo2.length; i++) {
            str = gsub(str, jisyo2[i][1], jisyo2[i][0]);
        }
    }
    document.kkh.tArea.value = str;
}

function aozoraToRuby(text) {
    if (!text) return "";

    let processedText = text.trim();

    processedText = processedText.replace(
        /｜([^《\n]+)《([^》\n]+)》/g,
        '<ruby>$1<rp>（</rp><rt>$2</rt><rp>）</rp></ruby>'
    );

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