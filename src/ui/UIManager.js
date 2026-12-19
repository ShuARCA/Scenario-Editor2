/**
 * UIインタラクションロジック
 * サイドバーの開閉やリサイズなどのUI操作を管理します。
 */
export class UIManager {
    constructor() {
        this.sidebar = document.getElementById('sidebar');
        this.toggleSidebarBtn = document.getElementById('toggleSidebar');
        this.resizer = document.getElementById('resizer');
        this.sidebarWidth = 250;
        this.isResizing = false;

        this.init();
    }

    init() {
        // 初期幅をCSS変数に適用
        this.sidebar.style.setProperty('--sidebar-width', `${this.sidebarWidth}px`);

        // スクロールバーホバー挙動の初期化
        this._initScrollbarHoverBehavior();

        // サイドバーの切り替え
        this.toggleSidebarBtn.addEventListener('click', () => {
            this.sidebar.classList.toggle('collapsed');
            // クラスの付け替えのみでアニメーションさせるため、JSによるwidth操作は削除
        });

        // サイドバーのリサイズ（ポインター・タッチ・マウス対応）
        const startSidebarResize = (e) => {
            if (e.button !== 0) return;
            if (this.sidebar.classList.contains('collapsed')) return;
            // 狭小画面（640px以下）のレイヤー管理モード時はリサイズを無効化
            if (this.sidebar.classList.contains('sidebar-layer-mode') && (typeof window !== 'undefined' && window.innerWidth <= 640)) return;
            this.isResizing = true;
            this.resizer.classList.add('resizing');
            document.body.style.cursor = 'col-resize';
            e.preventDefault();
            if (e.pointerId !== undefined) {
                this.resizer.setPointerCapture?.(e.pointerId);
            }
        };
        this.resizer.addEventListener('pointerdown', startSidebarResize);
        this.resizer.addEventListener('mousedown', startSidebarResize);

        // 垂直リサイズ（フローチャートとエディタの間、ポインター・タッチ・マウス対応）
        this.verticalResizer = document.getElementById('vertical-resizer');
        this.flowchartContainer = document.getElementById('flowchart-container');
        this.editorContainer = document.getElementById('editor-container');
        this.isVerticalResizing = false;

        const startVerticalResize = (e) => {
            if (e.button !== 0) return;
            if (this.flowchartContainer && this.flowchartContainer.classList.contains('collapsed')) return;
            this.isVerticalResizing = true;
            if (this.verticalResizer) {
                this.verticalResizer.classList.add('resizing');
                if (e.pointerId !== undefined) {
                    this.verticalResizer.setPointerCapture?.(e.pointerId);
                }
            }
            document.body.style.cursor = 'row-resize';
            e.preventDefault();
        };

        if (this.verticalResizer) {
            this.verticalResizer.addEventListener('pointerdown', startVerticalResize);
            this.verticalResizer.addEventListener('mousedown', startVerticalResize);
        }

        // 移動イベント（ポインター・マウス両対応）
        const handleMove = (e) => {
            // サイドバーリサイズ中
            if (this.isResizing) {
                const maxAllowedWidth = typeof window !== 'undefined' ? Math.min(500, window.innerWidth) : 500;
                const newWidth = Math.max(150, Math.min(maxAllowedWidth, e.clientX));
                this.sidebar.style.setProperty('--sidebar-width', `${newWidth}px`);
                this.sidebarWidth = newWidth;
            }

            // 垂直リサイズ中
            if (this.isVerticalResizing && this.flowchartContainer) {
                const containerRect = this.flowchartContainer.getBoundingClientRect();
                const containerTop = containerRect.top;
                const totalHeight = window.innerHeight;
                const maxAllowed = totalHeight - containerTop - 100;

                let newHeight = e.clientY - containerTop;
                newHeight = Math.max(100, Math.min(maxAllowed, newHeight));

                this.flowchartContainer.style.height = `${newHeight}px`;
                this.flowchartContainer.style.flexGrow = '0';
            }
        };

        document.addEventListener('pointermove', handleMove);
        document.addEventListener('mousemove', handleMove);

        // 終了イベント（ポインター・マウス両対応）
        const handleEnd = () => {
            let wasVertical = this.isVerticalResizing;
            if (this.isResizing) {
                this.isResizing = false;
                this.resizer.classList.remove('resizing');
                document.body.style.cursor = 'default';
            }
            if (this.isVerticalResizing) {
                this.isVerticalResizing = false;
                if (this.verticalResizer) {
                    this.verticalResizer.classList.remove('resizing');
                }
                document.body.style.cursor = 'default';
            }
            if (wasVertical) {
                window.dispatchEvent(new Event('resize'));
            }
        };

        document.addEventListener('pointerup', handleEnd);
        document.addEventListener('pointercancel', handleEnd);
        document.addEventListener('mouseup', handleEnd);
    }

    /**
     * スクロールバーのホバー表示挙動を初期化
     * マウスがスクロールエリアに入った時に表示し、エリア外へ移動した時に即座に非表示にします。
     * スクロール直後にマウスが離脱した際も、強制的にクラスを外すことでChromiumのGPUレイヤー残存を防ぎます。
     * @private
     */
    _initScrollbarHoverBehavior() {
        const SCROLL_CONTAINER_SELECTOR = [
            '#editor-container',
            '.sidebar-section',
            '.settings-sidebar',
            '.settings-main-area',
            '.settings-tab-content',
            '.start-sidebar',
            '.start-main-area',
            '.start-tab-content',
            '.start-recent-list',
            '.start-terms-container',
            '.html-export-body',
            '.pdf-export-body',
            '.ccss-preview',
            '.link-heading-list',
            '.custom-scrollbar'
        ].join(', ');

        let currentContainer = null;
        let scrollTimer = null;

        const updateHoverContainer = (e) => {
            const container = e.target?.closest ? e.target.closest(SCROLL_CONTAINER_SELECTOR) : null;
            if (container !== currentContainer) {
                if (currentContainer) {
                    currentContainer.classList.remove('is-scrollbar-visible');
                }
                currentContainer = container;
                if (currentContainer) {
                    currentContainer.classList.add('is-scrollbar-visible');
                }
            }
        };

        // マウスポインターの移動監視
        document.addEventListener('pointerover', updateHoverContainer, { passive: true });

        // 画面外への離脱時
        document.addEventListener('pointerout', (e) => {
            if (!e.relatedTarget && currentContainer) {
                currentContainer.classList.remove('is-scrollbar-visible');
                currentContainer = null;
            }
        }, { passive: true });

        // スクロール操作時（ホイールやトラックパッド）
        document.addEventListener('scroll', (e) => {
            const target = e.target;
            const container = target?.closest ? target.closest(SCROLL_CONTAINER_SELECTOR) : target;
            if (container && container.classList) {
                container.classList.add('is-scrollbar-visible');
                clearTimeout(scrollTimer);
                scrollTimer = setTimeout(() => {
                    // スクロール停止後、現在マウスがそのコンテナになければ即座に非表示化
                    if (currentContainer !== container) {
                        container.classList.remove('is-scrollbar-visible');
                    }
                }, 400);
            }
        }, { capture: true, passive: true });
    }
}
