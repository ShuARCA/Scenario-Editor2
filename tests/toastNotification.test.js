import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ToastNotification } from '../src/ui/ToastNotification.js';
import { EventBus } from '../src/core/EventBus.js';

describe('ToastNotification (トースト通知マネージャー)', () => {
    let toastNotification;
    let eventBus;

    beforeEach(() => {
        vi.useFakeTimers();
        document.body.innerHTML = '';
        eventBus = new EventBus();
        toastNotification = new ToastNotification({ eventBus, defaultDuration: 3000 });
    });

    afterEach(() => {
        if (toastNotification) {
            toastNotification.destroy();
        }
        vi.clearAllTimers();
        vi.useRealTimers();
        document.body.innerHTML = '';
    });

    it('トーストコンテナが正しく取得・動的生成されること', () => {
        const container = toastNotification.getContainer();
        expect(container).not.toBeNull();
        expect(container.classList.contains('toast-container')).toBe(true);
        expect(container.getAttribute('role')).toBe('status');
        expect(container.getAttribute('aria-live')).toBe('polite');
        expect(document.body.contains(container)).toBe(true);
    });

    it('show() で指定したメッセージと種別のトースト要素が追加されること', () => {
        const toast = toastNotification.show('保存が完了しました', 'success');

        expect(toast).not.toBeNull();
        expect(toast.classList.contains('toast')).toBe(true);
        expect(toast.classList.contains('toast-success')).toBe(true);

        const messageEl = toast.querySelector('.toast-message');
        expect(messageEl).not.toBeNull();
        expect(messageEl.textContent).toBe('保存が完了しました');

        const iconEl = toast.querySelector('.toast-icon');
        expect(iconEl).not.toBeNull();
        expect(iconEl.querySelector('svg')).not.toBeNull();

        const closeBtn = toast.querySelector('.toast-close-btn');
        expect(closeBtn).not.toBeNull();
    });

    it('メッセージ内のHTMLが安全にエスケープ（textContent利用）されること (XSS防止)', () => {
        const malicious = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
        const toast = toastNotification.show(malicious, 'info');

        const messageEl = toast.querySelector('.toast-message');
        expect(messageEl.textContent).toBe(malicious);
        expect(messageEl.children.length).toBe(0);
        expect(toast.querySelector('script')).toBeNull();
        expect(toast.querySelector('img')).toBeNull();
    });

    it('指定秒数 (デフォルト3000ms) 経過後に自動で非表示になり、DOMから削除されること', () => {
        const toast = toastNotification.show('読み込みが完了しました', 'success', 3000);
        const container = toastNotification.getContainer();

        expect(container.contains(toast)).toBe(true);

        // 3000ms進める
        vi.advanceTimersByTime(3000);
        expect(toast.classList.contains('hiding')).toBe(true);

        // 退場アニメーション完了用タイマー (300ms) を進める
        vi.advanceTimersByTime(350);
        expect(container.contains(toast)).toBe(false);
    });

    it('閉じるボタンをクリックすると即座に非表示処理が開始されること', () => {
        const toast = toastNotification.show('インポートが完了しました', 'success');
        const closeBtn = toast.querySelector('.toast-close-btn');

        closeBtn.click();
        expect(toast.classList.contains('hiding')).toBe(true);

        vi.advanceTimersByTime(350);
        expect(toastNotification.getContainer().contains(toast)).toBe(false);
    });

    it('マウスホバー (mouseenter) 中は自動消去タイマーが停止し、離れた (mouseleave) 後に再開すること', () => {
        const toast = toastNotification.show('エクスポートが完了しました', 'success', 3000);

        // 2000ms 経過
        vi.advanceTimersByTime(2000);
        expect(toast.classList.contains('hiding')).toBe(false);

        // マウスホバー
        toast.dispatchEvent(new MouseEvent('mouseenter'));

        // ホバー中に本来の期限 (残り1000ms + 余分な2000ms) を超えても消えない
        vi.advanceTimersByTime(3000);
        expect(toast.classList.contains('hiding')).toBe(false);

        // マウスが離れる
        toast.dispatchEvent(new MouseEvent('mouseleave'));

        // mouseleave 後のディレイ (1500ms) 経過で消去開始
        vi.advanceTimersByTime(1400);
        expect(toast.classList.contains('hiding')).toBe(false);
        vi.advanceTimersByTime(200);
        expect(toast.classList.contains('hiding')).toBe(true);
    });

    it('EventBus 経由で toast:show イベントを受信した際に通知が表示されること', () => {
        eventBus.emit('toast:show', {
            message: 'EventBus通知テスト',
            type: 'warning'
        });

        const container = toastNotification.getContainer();
        const toast = container.querySelector('.toast');

        expect(toast).not.toBeNull();
        expect(toast.classList.contains('toast-warning')).toBe(true);
        expect(toast.querySelector('.toast-message').textContent).toBe('EventBus通知テスト');
    });

    it('clearAll() で表示中の全トーストが非表示になること', () => {
        toastNotification.show('通知1');
        toastNotification.show('通知2');
        toastNotification.show('通知3');

        expect(toastNotification.getContainer().querySelectorAll('.toast').length).toBe(3);

        toastNotification.clearAll();

        vi.advanceTimersByTime(350);
        expect(toastNotification.getContainer().querySelectorAll('.toast').length).toBe(0);
    });
});

