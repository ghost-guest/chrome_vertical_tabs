// 创建 Shadow DOM 容器以隔离样式
const containerByMe = document.createElement('div');
containerByMe.id = 'crx-vertical-tabs-root';
containerByMe.style.position = 'fixed';
containerByMe.style.top = '0';
containerByMe.style.left = '0';
containerByMe.style.zIndex = '2147483647'; // 顶级层级
containerByMe.style.height = '100vh';
containerByMe.style.pointerEvents = 'none'; // 容器默认不阻挡点击，内部元素开启

document.documentElement.appendChild(containerByMe);

const shadow = containerByMe.attachShadow({ mode: 'open' });

// 样式定义
const style = document.createElement('style');
style.textContent = `
  :host {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  
  /* 侧边栏主体 */
  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    width: 60px; /* 默认收起宽度 */
    height: 100vh;
    background: transparent;
    transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1), background 0.3s ease;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    pointer-events: auto; /* 恢复点击 */
    box-shadow: none;
  }

  /* 悬停展开状态 */
  .sidebar:hover {
    width: 280px;
    background: rgba(30, 30, 46, 0.95); /* 深色背景 */
    box-shadow: 4px 0 15px rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(10px);
  }

  /* 装饰条（指示器） */
  .indicator {
    position: absolute;
    top: 0;
    left: 0;
    width: 5px;
    height: 100%;
    background: transparent;
    z-index: 10;
  }
  
  .sidebar:hover .indicator {
    background: #7c7cf8; /* 展开时显示紫色条 */
    width: 2px;
  }
  
  /* 头部 */
  .header {
    padding: 15px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    opacity: 0;
    transform: translateX(-20px);
    transition: all 0.2s ease;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    white-space: nowrap;
  }

  .sidebar:hover .header {
    opacity: 1;
    transform: translateX(0);
    transition-delay: 0.1s;
  }

  .title {
    color: #fff;
    font-weight: 600;
    font-size: 14px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  /* 列表容器 */
  .tabs-list {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    list-style: none;
    padding: 10px 0;
    margin: 0;
  }

  /* 滚动条 */
  .tabs-list::-webkit-scrollbar {
    width: 4px;
  }
  .tabs-list::-webkit-scrollbar-track {
    background: transparent;
  }
  .tabs-list::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 2px;
  }

  /* 标签项 */
  .tab-item {
    padding: 8px 15px;
    display: flex;
    align-items: center;
    cursor: pointer;
    transition: background 0.2s;
    color: rgba(255,255,255,0.7);
    position: relative;
    height: 36px;
  }

  .tab-item:hover {
    background: rgba(255,255,255,0.1);
    color: #fff;
  }

  .tab-item.active {
    background: rgba(124, 124, 248, 0.2);
    color: #fff;
    border-left: 3px solid #7c7cf8;
  }

  /* 标签内容 - 只在展开时显示文本 */
  .tab-content {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
    opacity: 0; /* 默认隐藏文本 */
    transition: opacity 0.2s;
  }

  .sidebar:hover .tab-content {
    opacity: 1;
    transition-delay: 0.1s;
  }
  
  /* 图标始终可见（但在折叠状态下可能需要调整位置） */
  .tab-favicon {
    width: 16px;
    height: 16px;
    margin-right: 12px;
    flex-shrink: 0;
    border-radius: 2px;
  }

  /* 在折叠模式下，让图标居中显示在窄条中 */
  .tab-item .tab-favicon {
    position: absolute;
    left: 12px; /* 固定位置 */
    transition: left 0.3s;
  }
  
  /* 标题文本 */
  .tab-title {
    font-size: 13px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-left: 28px; /* 给绝对定位的图标留出空间 */
  }

  /* 关闭按钮 */
  .close-btn {
    width: 20px;
    height: 20px;
    border: none;
    background: transparent;
    color: rgba(255,255,255,0.5);
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0;
    transition: all 0.2s;
    margin-left: 5px;
  }

  .tab-item:hover .close-btn {
    opacity: 1;
  }

  .close-btn:hover {
    background: #ff5555;
    color: white;
  }

  /* 新建按钮 */
  .new-tab-btn {
    width: 24px;
    height: 24px;
    background: #7c7cf8;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .new-tab-btn:hover {
    transform: scale(1.1);
  }
  
  /* 收起图标指示 */
  .collapse-icon {
    position: absolute;
    bottom: 10px;
    left: 20px;
    color: rgba(255,255,255,0.3);
    font-size: 20px;
    transition: opacity 0.2s;
  }
  .sidebar:hover .collapse-icon {
    opacity: 0;
  }

  /* 固定（Pin）状态 */
  .sidebar.pinned {
    width: 280px;
    background: rgba(30, 30, 46, 0.95);
    box-shadow: 4px 0 15px rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(10px);
  }
  
  .sidebar.pinned .header {
    opacity: 1;
    transform: translateX(0);
  }
  
  .sidebar.pinned .indicator {
    background: #7c7cf8;
    width: 2px;
  }

  .sidebar.pinned .tab-content {
    opacity: 1;
  }
  
  .sidebar.pinned .collapse-icon {
    opacity: 0;
  }

  /* 固定按钮 */
  .pin-btn {
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.5);
    cursor: pointer;
    font-size: 16px;
    padding: 0 4px; /* 减少内边距 */
    margin-right: -4px; /* 微调位置 */
    transition: color 0.2s;
    display: flex; /* 确保图标对齐 */
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
  }
  
  .pin-btn:hover {
    color: #fff;
  }
  
  .pin-btn.active {
    color: #7c7cf8;
    transform: rotate(45deg); /* 简单的视觉反馈 */
  }
`;
shadow.appendChild(style);

// 构建 HTML 结构
const sidebar = document.createElement('div');
sidebar.className = 'sidebar';
sidebar.innerHTML = `
  <div class="indicator"></div>
  <div class="header">
    <div class="title">
      <span>🐱 列表</span>
      <button class="pin-btn" title="固定/取消固定">📌</button>
    </div>
    <button class="new-tab-btn" title="新建标签页">+</button>
  </div>
  <ul class="tabs-list"></ul>
  <!-- 收起时的简单指示图标 -->
  <div class="collapse-icon">≡</div>
`;
shadow.appendChild(sidebar);

const tabsList = sidebar.querySelector('.tabs-list');
const newTabBtn = sidebar.querySelector('.new-tab-btn');
const pinBtn = sidebar.querySelector('.pin-btn');

// 状态
let currentTabs = [];
let isPinned = false;

// 初始化
function init() {
  // 加载固定状态
  chrome.storage.local.get(['isPinned'], (result) => {
    isPinned = result.isPinned || false;
    updatePinState();
  });

  // 获取初始标签数据
  chrome.runtime.sendMessage({ type: 'GET_TABS' }, (tabs) => {
    if (tabs) {
      currentTabs = tabs;
      renderTabs();
    }
  });

  // 绑定新建按钮
  newTabBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'CREATE_TAB' });
  });

  // 绑定固定按钮
  pinBtn.addEventListener('click', togglePin);
}

// 切换固定状态
function togglePin() {
  isPinned = !isPinned;
  // 保存状态到 storage，触发其他页面同步
  chrome.storage.local.set({ isPinned });
  updatePinState();
}

// 更新固定状态 UI
function updatePinState() {
  if (isPinned) {
    sidebar.classList.add('pinned');
    pinBtn.classList.add('active');
    pinBtn.title = "取消固定";
  } else {
    sidebar.classList.remove('pinned');
    pinBtn.classList.remove('active');
    pinBtn.title = "固定侧边栏";
  }
}

// 监听 Storage 变化（实现跨标签页同步固定状态）
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.isPinned) {
    isPinned = changes.isPinned.newValue;
    updatePinState();
  }
});

// 渲染列表
function renderTabs() {
  tabsList.innerHTML = '';

  currentTabs.forEach(tab => {
    const li = document.createElement('li');
    li.className = `tab-item ${tab.active ? 'active' : ''}`;

    // Favicon 处理
    let iconSrc = tab.favIconUrl || '';
    if (!iconSrc || iconSrc.startsWith('chrome://')) {
      // 使用默认透明占位或通用图标
      iconSrc = '';
    }

    // 如果没有图标，生成一个首字母图标
    let iconHtml = '';
    if (iconSrc) {
      iconHtml = `<img src="${iconSrc}" class="tab-favicon" onerror="this.style.display='none'">`;
    } else {
      const char = (tab.title || 'N').charAt(0).toUpperCase();
      iconHtml = `<div class="tab-favicon" style="background:#555;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;">${char}</div>`;
    }

    li.innerHTML = `
      ${iconHtml}
      <div class="tab-content">
        <span class="tab-title" title="${tab.title}">${tab.title}</span>
        <button class="close-btn" title="关闭">×</button>
      </div>
    `;

    // 点击切换
    li.addEventListener('click', (e) => {
      // 如果点击的是关闭按钮，不切换
      if (e.target.closest('.close-btn')) return;
      chrome.runtime.sendMessage({ type: 'SWITCH_TAB', tabId: tab.id });
    });

    // 点击关闭
    const closeBtn = li.querySelector('.close-btn');
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      chrome.runtime.sendMessage({ type: 'CLOSE_TAB', tabId: tab.id });
    });

    tabsList.appendChild(li);
  });
}

// 监听消息
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'TABS_UPDATED') {
    currentTabs = message.tabs;
    renderTabs();
  }
});

// 启动
init();
