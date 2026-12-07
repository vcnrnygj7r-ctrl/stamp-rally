
// 印章总数
const totalStamps = 4;

// 四季名称
const seasons = ["春", "夏", "秋", "冬"];

// 读取之前的收集记录
let collected = JSON.parse(
    localStorage.getItem("collectedStamps") || "[]"
);

// 记录本次新获得的印章
let newStamp = null;

// 读取二维码中的编号
const params = new URLSearchParams(
    window.location.search
);

const stampId = Number(params.get("id"));

// 扫码提示
let notice = "";

// 判断印章编号
if (
    Number.isInteger(stampId) &&
    stampId >= 1 &&
    stampId <= totalStamps
) {
    if (!collected.includes(stampId)) {

        // 获得新印章
        collected.push(stampId);
        newStamp = stampId;

        // 保存记录
        localStorage.setItem(
            "collectedStamps",
            JSON.stringify(collected)
        );

        notice =
            seasons[stampId - 1] +
            "のスタンプを獲得しました！";

    } else {

        // 重复扫码提示
        notice =
            "すでに獲得したスタンプです。";
    }
}

// 清除网址中的印章参数
if (params.has("id")) {
    params.delete("id");

    const query = params.toString();

    history.replaceState(
        null,
        "",
        location.pathname +
        (query ? "?" + query : "") +
        location.hash
    );
}

// 更新印章图片
for (let i = 1; i <= totalStamps; i++) {

    const stamp = document.getElementById(
        "stamp" + i
    );

    if (collected.includes(i)) {

        stamp.classList.add("collected");

        stamp.innerHTML = `
            <img src="images/stamp0${i}.svg"
                 alt="${seasons[i - 1]}のスタンプ"
                 class="stamp-image">
        `;

        // 仅新获得的印章播放动画
        if (i === newStamp) {
            stamp.classList.add("new-stamp");
        }
    }
}

// 更新收集进度
document.getElementById("progress").textContent =
    collected.length + " / " + totalStamps;

// 显示扫码提示
document.getElementById("notice").textContent =
    notice;

// 判断是否集齐
const message = document.getElementById("message");

if (collected.length === totalStamps) {

    message.textContent =
        "四季のスタンプがそろいました！";

    message.classList.add("complete");

} else {

    message.textContent =
        "あと " +
        (totalStamps - collected.length) +
        " つでコンプリート！";
}

// 重置收集记录
function resetStamps() {

    if (confirm("スタンプをリセットしますか？")) {

        localStorage.removeItem("collectedStamps");

        location.replace("stamp.html");
    }
}
