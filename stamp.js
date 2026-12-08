
// ========================================
// 1. 基础设置
// ========================================

const totalStamps = 4;
const seasons = ["春", "夏", "秋", "冬"];
const storageKey = "collectedStamps";

let collected = readStamps();

let qrScanner = null;
let scanning = false;
let starting = false;
let processing = false;
let stopping = false;


// ========================================
// 2. 读取和保存集章记录
// ========================================

function readStamps() {
    try {
        const data = JSON.parse(
            localStorage.getItem(storageKey) || "[]"
        );

        if (!Array.isArray(data)) return [];

        return [...new Set(data)].filter(
            id => Number.isInteger(id) &&
                  id >= 1 && id <= totalStamps
        );

    } catch {
        return [];
    }
}

function saveStamps() {
    localStorage.setItem(
        storageKey,
        JSON.stringify(collected)
    );
}


// ========================================
// 3. 获得印章
// ========================================

function collectStamp(id) {

    collected = readStamps();

    if (
        !Number.isInteger(id) ||
        id < 1 ||
        id > totalStamps
    ) {
        return;
    }

    const notice = document.getElementById("notice");

    // 判断是否已经获得
    if (collected.includes(id)) {

        notice.textContent =
            "すでに獲得したスタンプです。";

        renderStamps();
        return;
    }

    // 添加新印章
    collected.push(id);
    saveStamps();

    notice.textContent =
        seasons[id - 1] +
        "のスタンプを獲得しました！";

    // 更新当前页面，并播放盖章动画
    renderStamps(id);
}


// ========================================
// 4. 更新印章显示
// ========================================

function renderStamps(newStamp = null) {

    for (let i = 1; i <= totalStamps; i++) {

        const stamp = document.getElementById(
            "stamp" + i
        );

        stamp.classList.remove(
            "collected",
            "new-stamp"
        );

        if (collected.includes(i)) {

            stamp.classList.add("collected");

            stamp.innerHTML = `
                <img
                    src="images/stamp0${i}.svg"
                    alt="${seasons[i - 1]}のスタンプ"
                    class="stamp-image"
                >
            `;

            // 仅新获得的印章播放动画
            if (i === newStamp) {
                stamp.classList.add("new-stamp");
            }

        } else {

            stamp.textContent = "0" + i;
        }
    }

    // 更新收集数量
    document.getElementById("progress").textContent =
        collected.length + " / " + totalStamps;

    const message = document.getElementById("message");

    
    // 判断是否集齐4枚
    if (collected.length === totalStamps) {

        message.textContent =
            "四季のスタンプがそろいました！";

        message.classList.add("complete");

    } else {

        message.textContent =
            "あと " +
            (totalStamps - collected.length) +
            " つでコンプリート！";

        message.classList.remove("complete");
    }

    // 新增：控制 GOAL 画面
    const goal = document.getElementById("goal");

    const isComplete =
        collected.length === totalStamps;

    goal.hidden = !isComplete;

    // 获得最后一枚印章时
    if (isComplete && newStamp !== null) {

        goal.classList.add("goal-animation");

        requestAnimationFrame(() => {
            goal.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });
        setTimeout(() => {
            if (collected.length === totalStamps) {
                goal.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
            }
        }, 1000);

    } else {

        goal.classList.remove("goal-animation");
    }
}



// ========================================
// 5. 手机自带相机扫码
// ========================================

const params = new URLSearchParams(
    window.location.search
);

const stampId = Number(params.get("id"));

if (
    Number.isInteger(stampId) &&
    stampId >= 1 &&
    stampId <= totalStamps
) {

    collectStamp(stampId);

} else {

    renderStamps();
}

// 获得印章后清除网址中的id参数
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


// ========================================
// 6. 不同标签页之间同步
// ========================================

function syncStamps() {

    const latest = readStamps();

    if (
        JSON.stringify(latest) !==
        JSON.stringify(collected)
    ) {

        collected = latest;

        document.getElementById("notice")
            .textContent = "";

        renderStamps();
    }
}

window.addEventListener("storage", event => {

    if (
        event.key === storageKey ||
        event.key === null
    ) {
        syncStamps();
    }
});

document.addEventListener(
    "visibilitychange",
    () => {

        if (document.visibilityState === "visible") {
            syncStamps();
        }
    }
);

window.addEventListener("pageshow", syncStamps);


// ========================================
// 7. 启动网页内摄像头
// ========================================

async function startScanner() {

    if (starting || scanning || stopping) return;

    const reader =
        document.getElementById("reader");

    const scanButton =
        document.getElementById("scan-button");

    const stopButton =
        document.getElementById("stop-button");

    const scanMessage =
        document.getElementById("scan-message");

    starting = true;
    processing = false;

    scanMessage.textContent = "";
    scanButton.disabled = true;

    try {

        reader.hidden = false;

        qrScanner = new Html5Qrcode("reader");

        await qrScanner.start(

            // 优先使用后置摄像头
            { facingMode: "environment" },

            {
                fps: 10
            },

            // 识别成功后的处理
            onScanSuccess
        );

        scanning = true;
        stopButton.hidden = false;

        reader.scrollIntoView({
            block: "center",
            behavior: "smooth"
        });

    } catch (error) {

        console.error(error);

        if (qrScanner) {
            try {
                qrScanner.clear();
            } catch {}
        }

        qrScanner = null;
        reader.hidden = true;
        stopButton.hidden = true;
        scanButton.disabled = false;

        scanMessage.textContent =
            "カメラを起動できませんでした。";

    } finally {

        starting = false;
    }
}


// ========================================
// 8. 识别二维码
// ========================================

async function onScanSuccess(decodedText) {

    if (!scanning || processing || stopping) return;

    let url;

    try {

        url = new URL(decodedText);

    } catch {

        document.getElementById("scan-message")
            .textContent =
                "対象のQRコードではありません。";

        return;
    }

    const id = url.searchParams.get("id");

    // 判断是否为本次活动的二维码
    if (
        url.origin !== location.origin ||
        url.pathname !== location.pathname ||
        !["1", "2", "3", "4"].includes(id)
    ) {

        document.getElementById("scan-message")
            .textContent =
                "対象のQRコードではありません。";

        return;
    }

    processing = true;

    // 关闭摄像头
    await stopScanner();

    // 直接在当前页面获得印章
    collectStamp(Number(id));
    // 尚未集齐时，返回印章显示区域
    if (collected.length < totalStamps) {

        document.getElementById("progress")
         .scrollIntoView({
            block: "center",
            behavior: "smooth"
        });
    }
    processing = false;

}


// ========================================
// 9. 关闭摄像头
// ========================================

async function stopScanner() {

    if (stopping || starting) return;

    stopping = true;

    try {

        if (scanning && qrScanner) {
            await qrScanner.stop();
            qrScanner.clear();
        }

    } catch (error) {

        console.error(error);

        // 尝试释放仍在使用的摄像头
        document.querySelectorAll("#reader video")
            .forEach(video => {
                video.srcObject?.getTracks()
                    .forEach(track => track.stop());
            });
    }

    scanning = false;
    qrScanner = null;
    stopping = false;

    document.getElementById("reader")
        .hidden = true;

    document.getElementById("stop-button")
        .hidden = true;

    document.getElementById("scan-button")
        .disabled = false;

    document.getElementById("scan-message")
        .textContent = "";
}


// ========================================
// 10. 重置集章记录
// ========================================

async function resetStamps() {

    if (starting || processing || stopping) return;

    if (
        !confirm("スタンプをリセットしますか？")
    ) {
        return;
    }

    await stopScanner();

    localStorage.removeItem(storageKey);

    collected = [];

    document.getElementById("notice")
        .textContent = "";

    renderStamps();
}
