
const totalStamps = 4;

// 读取之前获得的印章
let collected = JSON.parse(
    localStorage.getItem("collectedStamps") || "[]"
);

// 读取二维码网址中的印章编号
const params = new URLSearchParams(
    window.location.search
);

const stampId = Number(params.get("id"));

// 获得印章
if (
    Number.isInteger(stampId) &&
    stampId >= 1 &&
    stampId <= totalStamps &&
    !collected.includes(stampId)
) {
    collected.push(stampId);

    localStorage.setItem(
        "collectedStamps",
        JSON.stringify(collected)
    );
}

// 更新印章显示状态
for (let i = 1; i <= totalStamps; i++) {
    const stamp = document.getElementById(
        "stamp" + i
    );

   
if (collected.includes(i)) {
    stamp.classList.add("collected");

    stamp.innerHTML = `
        <img src="images/stamp0${i}.svg"
             alt="スタンプ ${i}"
             class="stamp-image">
    `;
}

}

// 更新收集进度
document.getElementById("progress").textContent =
    collected.length + " / " + totalStamps;

// 判断是否完成
if (collected.length === totalStamps) {
    document.getElementById("message").textContent =
        "すべてのスタンプを集めました！";
} else {
    document.getElementById("message").textContent =
        "あと " + (totalStamps - collected.length) +
        " つでコンプリート！";
}
