
// ========================================
// 1. 基础设置
// ========================================

const totalStamps = 4;
const seasons = ["春", "夏", "秋", "冬"];
const storageKey = "collectedStamps";

// GOAL 出现前的等待时间（毫秒）
const goalDelay = 1000;

let collected = readStamps();

let qrScanner = null;
let scanning = false;
let starting = false;
let processing = false;
let stopping = false;
let resetting = false;

let goalTimer = null;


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
                  id >= 1 &&
                  id <= totalStamps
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

    // 检查印章编号
    if (
        !Number.isInteger(id) ||
        id < 1 ||
        id > totalStamps
    ) {
        return;
    }

    const notice =
        document.getElementById("notice");

    // 判断是否已经获得
    if (collected.includes(id)) {

        notice.textContent =
            "すでに獲得したスタンプです。";

        renderStamps();

        document.getElementById("stamp" + id)
            .scrollIntoView({
                behavior: "auto",
                block: "center"
            });

        return;
    }

    // 添加新印章
    collected.push(id);

    // 保存收集记录
    try {

        saveStamps();

    } catch (error) {

        console.error(error);

        collected = readStamps();

        notice.textContent =
            "スタンプを保存できませんでした。";

        renderStamps();

        return;
    }

    // 显示获得提示
    notice.textContent =
        seasons[id - 1] +
        "のスタンプを獲得しました！";

    // 更新印章，并播放动画
    renderStamps(id);
}


// ========================================
// 4. 更新印章显示
// ========================================

function renderStamps(newStamp = null) {

    // 清除之前的 GOAL 延迟任务
    clearTimeout(goalTimer);
    goalTimer = null;

    // 更新四枚印章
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

    const message =
        document.getElementById("message");

    const isComplete =
        collected.length === totalStamps;

    // 判断是否集齐4枚
    if (isComplete) {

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


    // ====================================
    // 5. 控制 GOAL 画面
    // ====================================

    const goal =
        document.getElementById("goal");

    goal.classList.remove("goal-animation");

    // 尚未集齐时
    if (!isComplete) {

        goal.hidden = true;

    // 刚刚获得最后一枚印章
    } else if (newStamp !== null) {

        // 先隐藏 GOAL
        goal.hidden = true;

        // 等待最后一枚印章动画结束
        goalTimer = setTimeout(() => {

            goalTimer = null;

            // 再次确认已经集齐
            if (collected.length === totalStamps) {

                // 显示 GOAL
                goal.hidden = false;

                // 播放 GOAL 动画
                goal.classList.add("goal-animation");

                // 滚动到 GOAL 区域
                goal.scrollIntoView({

                    behavior: window.matchMedia(
                        "(prefers-reduced-motion: reduce)"
                    ).matches ? "auto" : "smooth",

                    block: "center"
                });
            }

        }, goalDelay);

    // 已经集齐后重新打开网页
    } else {

        goal.hidden = false;
    }

    // 获得新印章时，先显示该印章的位置
    if (newStamp !== null) {

        document.getElementById("stamp" + newStamp)
            .scrollIntoView({
                behavior: "auto",
                block: "center"
            });
    }
}


// ========================================
// 6. 手机自带相机扫码
// ========================================

function initializePage() {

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

    // 获得印章后清除网址中的 id 参数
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
}


// ========================================
// 7. 不同标签页之间同步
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

window.addEventListener(
    "pageshow",
    syncStamps
);


// ========================================
// 8. 启动网页内摄像头
// ========================================

async function startScanner() {

    if (
        starting ||
        scanning ||
        stopping ||
        processing ||
        resetting
    ) return;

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
// 9. 识别二维码
// ========================================

async function onScanSuccess(decodedText) {

    if (
        !scanning ||
        starting ||
        processing ||
        stopping ||
        resetting
    ) return;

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

    // 只接受本次活动的二维码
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

    try {

        // 关闭摄像头
        await stopScanner();

        // 在当前页面获得印章
        collectStamp(Number(id));

    } finally {

        processing = false;
    }
}


// ========================================
// 10. 关闭摄像头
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

        // 尝试释放摄像头
        document.querySelectorAll("#reader video")
            .forEach(video => {

                video.srcObject?.getTracks()
                    .forEach(track => track.stop());
            });

        document.getElementById("reader")
            .replaceChildren();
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
// 11. 重置集章记录
// ========================================

async function resetStamps() {

    if (
        starting ||
        processing ||
        stopping ||
        resetting
    ) return;

    if (
        !confirm("スタンプをリセットしますか？")
    ) {
        return;
    }

    resetting = true;

    try {

        // 取消 GOAL 延迟动画
        clearTimeout(goalTimer);
        goalTimer = null;

        // 关闭摄像头
        await stopScanner();

        // 删除浏览器保存的集章记录
        localStorage.removeItem(storageKey);

        // 清空当前收集记录
        collected = [];

        // 清空提示
        document.getElementById("notice")
            .textContent = "";

        // 恢复初始状态
        renderStamps();

        // 返回页面顶部
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } catch (error) {

        console.error(error);

        document.getElementById("notice")
            .textContent =
                "リセットできませんでした。";

    } finally {

        resetting = false;
    }
}


// ========================================
// 12. 初始化网页
// ========================================

initializePage();
