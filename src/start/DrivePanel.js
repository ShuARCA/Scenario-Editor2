/**
 * Google ドライブタブ UI パネル（将来機能スタブ）
 * 
 * Google Drive との連携UIを提供します。
 * 現在は先行UIとしてログイン案内とファイル一覧スケルトンを表示します。
 */

export class DrivePanel {
    /**
     * @param {Object} [options]
     * @param {import('../storage/GoogleDriveProvider.js').GoogleDriveProvider} [options.googleDriveProvider]
     */
    constructor(options = {}) {
        this.googleDriveProvider = options.googleDriveProvider || null;
        this.container = null;
        this.isLoggedIn = false;
        this.userInfo = null;
    }

    /**
     * パネルをマウントして初期描画
     * @param {HTMLElement|string} mountElement
     */
    mount(mountElement) {
        this.container = typeof mountElement === 'string'
            ? document.getElementById(mountElement)
            : mountElement;

        if (!this.container) return;
        this.render();
    }

    /**
     * UIを描画
     */
    render() {
        if (!this.container) return;

        this.container.innerHTML = `
            <h3>Google ドライブ連携</h3>
            <div class="start-drive-container">
                <div class="start-banner-notice">
                    <svg class="notice-icon" viewBox="0 0 24 24" width="20" height="20">
                        <path d="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z" fill="currentColor"/>
                    </svg>
                    <div>
                        <strong>Google ドライブ連携（将来機能）</strong><br>
                        作成したドキュメントを Google ドライブと自動同期・バックアップできる機能です。今後のアップデートにて正式リリース予定です。
                    </div>
                </div>
            </div>
        `;
        /*
                        <div class="start-drive-auth-box">
                            <div class="start-drive-user-info">
                                <div class="start-drive-avatar">
                                    <svg viewBox="0 0 24 24" width="20" height="20">
                                        <path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z" fill="currentColor"/>
                                    </svg>
                                </div>
                                <div>
                                    <div style="font-weight: 600; font-size: 14px; color: var(--text-color);">
                                        ${this.isLoggedIn ? (this.userInfo?.name || 'Google アカウント') : 'Google アカウント未連携'}
                                    </div>
                                    <div style="font-size: 12px; color: var(--text-muted);">
                                        ${this.isLoggedIn ? (this.userInfo?.email || 'ログイン済み') : 'ログインするとドライブ内のファイルに素早くアクセスできます'}
                                    </div>
                                </div>
                            </div>
                            <button id="start-drive-auth-btn" class="modal-actions" style="margin: 0;">
                                <button class="primary" style="display: flex; align-items: center; gap: 8px;">
                                    <svg viewBox="0 0 24 24" width="16" height="16">
                                        <path d="M7.71,3.5L1.15,15L4.58,21L11.13,9.5M9.73,15L6.3,21H19.42L22.85,15M22.28,14L15.42,2H8.58L8.57,2L15.43,14" fill="currentColor"/>
                                    </svg>
                                    <span>${this.isLoggedIn ? 'ログアウト' : 'Google アカウントでログイン'}</span>
                                </button>
                            </button>
                        </div>
        
                        <div style="margin-top: 8px;">
                            <h4 style="font-size: 14px; margin: 0 0 8px 0; color: var(--text-color);">ドライブ内のドキュメント</h4>
                            <div class="start-drive-files-placeholder">
                                <svg viewBox="0 0 24 24" width="32" height="32" style="color: var(--text-muted); opacity: 0.6;">
                                    <path d="M19.35,10.04C18.67,6.59 15.64,4 12,4C9.11,4 6.6,5.64 5.35,8.04C2.34,8.36 0,10.91 0,14A6,6 0 0,0 6,20H19A5,5 0 0,0 24,15C24,12.36 21.95,10.22 19.35,10.04Z" fill="currentColor"/>
                                </svg>
                                <p style="margin: 0;">${this.isLoggedIn ? 'ドライブ内の .zip ファイルを検索中...' : 'アカウントを連携すると、ドライブ上のファイル一覧が表示されます'}</p>
                            </div>
                        </div>
        */
        this._setupEvents();
    }

    /**
     * イベントリスナーを設定
     * @private
     */
    _setupEvents() {
        const authBtn = this.container?.querySelector('#start-drive-auth-btn button');
        if (authBtn) {
            authBtn.addEventListener('click', async () => {
                if (!this.isLoggedIn) {
                    if (this.googleDriveProvider) {
                        try {
                            const token = await this.googleDriveProvider.authorize();
                            if (token) {
                                this.isLoggedIn = true;
                                this.render();
                            }
                        } catch (err) {
                            console.warn('Google Drive 認証は現在準備中です:', err);
                            alert('Google Drive 連携機能は現在準備中です。正式リリースをお待ちください。');
                        }
                    } else {
                        alert('Google Drive 連携機能は現在準備中です。正式リリースをお待ちください。');
                    }
                } else {
                    this.isLoggedIn = false;
                    this.userInfo = null;
                    this.render();
                }
            });
        }
    }
}

