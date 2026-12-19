/**
 * @module ui/ToastNotification
 * トースト通知マネージャー
 * 
 * 画面右上（ヘッダー下部）に一時的なポップアップ通知を表示します。
 * 読み込み、インポート、保存、エクスポート完了などの通知に使用されます。
 */

/**
 * @typedef {'success' | 'info' | 'warning' | 'error'} ToastType
 */

const ICONS = {
    success: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
    warning: '<svg viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
    error: '<svg viewBox="0 0 24 24"><path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>'
};

export class ToastNotification {
    /**
     * @param {Object} [options]
     * @param {number} [options.defaultDuration=3000] - 表示時間 (ミリ秒)
     * @param {HTMLElement} [options.container] - コンテナ要素
     * @param {import('../core/EventBus.js').EventBus} [options.eventBus] - イベントバス
     */
    constructor(options = {}) {
        this.defaultDuration = options.defaultDuration || 3000;
        this.container = options.container || null;
        this.eventBus = options.eventBus || null;

        this._boundHandleToastEvent = this._handleToastEvent.bind(this);

        if (this.eventBus) {
            this.eventBus.on('toast:show', this._boundHandleToastEvent);
        }
    }

    /**
     * EventBusイベントハンドラー
     * @private
     */
    _handleToastEvent(payload) {
        if (!payload) return;
        const { message, type = 'success', duration } = payload;
        this.show(message, type, duration);
    }

    /**
     * トーストコンテナ要素を取得または動的生成します。
     * @returns {HTMLElement}
     */
    getContainer() {
        if (!this.container || !document.body.contains(this.container)) {
            let container = document.querySelector('.toast-container');
            if (!container) {
                container = document.createElement('div');
                container.className = 'toast-container';
                container.setAttribute('aria-live', 'polite');
                container.setAttribute('role', 'status');
                document.body.appendChild(container);
            }
            this.container = container;
        }
        return this.container;
    }

    /**
     * トースト通知を表示します。
     * @param {string} message - 表示するメッセージ
     * @param {ToastType} [type='success'] - 通知種別
     * @param {number} [duration=this.defaultDuration] - 表示時間 (ミリ秒)
     * @returns {HTMLElement} 生成されたトースト要素
     */
    show(message, type = 'success', duration = this.defaultDuration) {
        if (!message) return null;

        const container = this.getContainer();

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.setAttribute('role', 'status');

        // アイコン要素
        const iconEl = document.createElement('span');
        iconEl.className = 'toast-icon';
        iconEl.innerHTML = ICONS[type] || ICONS.info;

        // メッセージ要素（XSS安全にtextContentを使用）
        const messageEl = document.createElement('span');
        messageEl.className = 'toast-message';
        messageEl.textContent = message;

        // 閉じるボタン
        const closeBtn = document.createElement('button');
        closeBtn.className = 'toast-close-btn';
        closeBtn.setAttribute('type', 'button');
        closeBtn.setAttribute('aria-label', '閉じる');
        closeBtn.innerHTML = ICONS.close;

        toast.appendChild(iconEl);
        toast.appendChild(messageEl);
        toast.appendChild(closeBtn);

        container.appendChild(toast);

        // タイマー管理
        let timeoutId = null;
        let isHiding = false;

        const startTimer = (delay) => {
            clearTimer();
            if (delay > 0) {
                timeoutId = setTimeout(() => {
                    this.hide(toast);
                }, delay);
            }
        };

        const clearTimer = () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
                timeoutId = null;
            }
        };

        // 閉じるボタンクリック時
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            clearTimer();
            this.hide(toast);
        });

        // マウスホバー中は自動消去を保留、マウスが離れたら再開
        toast.addEventListener('mouseenter', () => {
            if (!isHiding) {
                clearTimer();
            }
        });

        toast.addEventListener('mouseleave', () => {
            if (!isHiding) {
                // ホバー解除後は1.5秒または元のdurationで再カウント
                startTimer(Math.min(1500, duration));
            }
        });

        // 自動消去の開始
        startTimer(duration);

        return toast;
    }

    /**
     * トースト通知を非表示にしてDOMから削除します。
     * @param {HTMLElement} toast - 削除対象のトースト要素
     */
    hide(toast) {
        if (!toast || toast._isHiding) return;
        toast._isHiding = true;
        toast.classList.add('hiding');

        const removeElement = () => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        };

        // アニメーション完了後に削除（フォールバック付き）
        const handleAnimationEnd = () => {
            toast.removeEventListener('animationend', handleAnimationEnd);
            removeElement();
        };

        toast.addEventListener('animationend', handleAnimationEnd);
        // 万が一animationendが発火しなかった場合のためのタイムアウトフォールバック
        setTimeout(removeElement, 300);
    }

    /**
     * すべてのトーストを即座に破棄します。
     */
    clearAll() {
        if (this.container) {
            const toasts = this.container.querySelectorAll('.toast');
            toasts.forEach(toast => this.hide(toast));
        }
    }

    /**
     * リソースを破棄します。
     */
    destroy() {
        if (this.eventBus) {
            this.eventBus.off('toast:show', this._boundHandleToastEvent);
        }
        if (this.container && this.container.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
        this.container = null;
    }
}

