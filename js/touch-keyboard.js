/**
 * 触屏软键盘桥接
 * 页面只有全局 keydown 监听，触屏设备弹不出软键盘。这里用隐藏输入框唤出软键盘，
 * 把输入框内容的变化转成按键交给 gameEngine.handleKeyDown（唯一的按键分发入口）。
 * 只在粗指针（触屏）设备上聚焦，桌面端行为不变。
 */
class TouchKeyboard {
    // 常驻一个空格：软键盘按退格时才有字符可删、才会产生 input 事件
    static PLACEHOLDER = ' ';
    static TYPING_AREAS = '.text-display, .racing-typing-panel, .target-word-container';

    constructor(input, button) {
        this.input = input;
        this.button = button;
        this.coarsePointer = window.matchMedia('(pointer: coarse)');
        this.composing = false;
        this.lastValue = '';

        this.resetValue();
        this.bindEvents();
        this.update();
    }

    resetValue() {
        this.input.value = TouchKeyboard.PLACEHOLDER;
        this.input.setSelectionRange(this.input.value.length, this.input.value.length);
        this.lastValue = this.input.value;
    }

    isActive() {
        const game = window.gameStore.getState('game');
        return game.isPlaying && !game.isPaused && !game.isCompleted;
    }

    focus() {
        this.input.focus({ preventScroll: true });
        // 等键盘弹起后把打字区域滚到可见处
        setTimeout(() => {
            document.querySelector(TouchKeyboard.TYPING_AREAS)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }, 300);
    }

    sendKey(key) {
        window.gameEngine?.handleKeyDown({ key, preventDefault() {} });
    }

    // 对比输入框新旧内容：少了几个字符补发几次退格，多出的字符逐个补发
    flushChanges() {
        const value = this.input.value;
        const previous = this.lastValue;
        let common = 0;
        while (common < value.length && common < previous.length && value[common] === previous[common]) {
            common++;
        }
        for (let i = common; i < previous.length; i++) {
            this.sendKey('Backspace');
        }
        for (const char of value.slice(common)) {
            this.sendKey(char);
        }
        this.lastValue = value;
    }

    update() {
        const active = this.isActive();
        const focused = document.activeElement === this.input;
        if (!active && focused) {
            this.input.blur(); // 收起键盘，露出结算界面
        }
        this.button.classList.toggle('hidden', !(this.coarsePointer.matches && active && !focused));
    }

    bindEvents() {
        // 物理键盘与 iOS 软键盘会发出带字符的 keydown，由 gameEngine 处理并 preventDefault，不会走到这里；
        // Android 软键盘的 keydown 不带字符（229），字符只出现在 input 事件里
        this.input.addEventListener('input', () => {
            this.flushChanges();
            // 输入法组合（如联想输入）进行中不能改值，否则会打断输入法；组合结束时再复位
            if (!this.composing) this.resetValue();
        });
        this.input.addEventListener('compositionstart', () => {
            this.composing = true;
        });
        this.input.addEventListener('compositionend', () => {
            this.composing = false;
            this.flushChanges();
            this.resetValue();
        });
        this.input.addEventListener('focus', () => this.update());
        this.input.addEventListener('blur', () => this.update());

        // 在游戏区域里点一下（包括开始按钮）就确保键盘弹出；冒泡阶段执行，此时开始按钮已把游戏切到进行中。
        // 必须在点击事件里同步 focus，iOS 才会弹出键盘。用 composedPath 判断位置：
        // 开始按钮可能已被 Vue 移出 DOM，closest() 找不到祖先
        const app = document.getElementById('vue-app');
        document.addEventListener('click', (e) => {
            if (!this.coarsePointer.matches || !this.isActive()) return;
            if (e.target === this.button || e.composedPath().includes(app)) {
                this.focus();
            }
        });

        window.gameStore.subscribe(() => this.update());
    }
}

window.touchKeyboard = new TouchKeyboard(
    document.getElementById('touchKeyboardInput'),
    document.getElementById('touchKeyboardBtn')
);
