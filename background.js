// 处理来自 Content Script 的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender).then(sendResponse).catch(err => {
        console.error('Action failed:', err);
        sendResponse({ error: err.message });
    });
    return true; // 保持通道开启以进行异步响应
});

async function handleMessage(message, sender) {
    switch (message.type) {
        case 'GET_TABS':
            const windowId = sender.tab ? sender.tab.windowId : (await chrome.windows.getCurrent()).id;
            return await chrome.tabs.query({ windowId });

        case 'SWITCH_TAB':
            await chrome.tabs.update(message.tabId, { active: true });
            return { success: true };

        case 'CLOSE_TAB':
            await chrome.tabs.remove(message.tabId);
            return { success: true };

        case 'CREATE_TAB':
            await chrome.tabs.create({ active: true });
            return { success: true };
    }
}

// 广播最新的标签列表给所有页面
async function broadcastTabsUpdate(windowId) {
    try {
        const tabs = await chrome.tabs.query({ windowId });
        const windowTabs = await chrome.tabs.query({ windowId });

        // 找到该端口下的所有标签页content script
        // 由于 content script 无法直接连接 runtime.connect 保持长连接比较复杂
        // 这里简单地向该窗口下的所有 tab 发送消息
        for (const tab of windowTabs) {
            if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('edge://')) {
                chrome.tabs.sendMessage(tab.id, {
                    type: 'TABS_UPDATED',
                    tabs: tabs
                }).catch(() => { }); // 忽略无法接收消息的页面（如未加载完成）
            }
        }
    } catch (e) {
        console.error(e);
    }
}

// 监听标签页变动事件
const events = [
    chrome.tabs.onCreated,
    chrome.tabs.onUpdated,
    chrome.tabs.onRemoved,
    chrome.tabs.onActivated,
    chrome.tabs.onMoved
];

events.forEach(event => {
    event.addListener((...args) => {
        // 获取变更发生的 windowId
        // 不同的事件参数不同，这里简单处理：直接获取当前窗口广播
        // 对于更精确的处理，可以解析参数中的 windowId
        chrome.windows.getCurrent().then(window => {
            broadcastTabsUpdate(window.id);
        }).catch(() => { });
    });
});
