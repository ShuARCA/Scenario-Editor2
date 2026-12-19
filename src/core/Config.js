/**
 * アプリケーション設定
 * 
 * マジックナンバーや定数をここで一元管理します。
 * アプリケーション全体で使用される設定値を定義します。
 * 
 * @module core/Config
 */

/**
 * アプリケーション設定オブジェクト
 * @constant {Object}
 */
export const CONFIG = {
    // =====================================================
    // フローチャート設定
    // =====================================================
    FLOWCHART: {
        /** シェイプのデフォルトサイズ設定 */
        SHAPE: {
            WIDTH: 120,          // デフォルト幅（px）
            HEIGHT: 36,          // デフォルト高さ（px）
            MIN_WIDTH: 120,      // 最小幅（px）
            MIN_HEIGHT: 36       // 最小高さ（px）
        },

        /** レイアウト設定 */
        LAYOUT: {
            START_X: 50,             // 初期配置X座標
            START_Y: 50,             // 初期配置Y座標
            STEP_X: 150,             // 横方向の間隔
            STEP_Y: 100,             // 縦方向の間隔
            WRAP_X: 800,             // 折り返し位置
            GROUP_PADDING: 20,        // グループの内側余白
            GROUP_HEADER_HEIGHT: 40,  // グループヘッダーの高さ
            GROUP_MODE_DEFAULT: 'inline' // グループ表示モードのデフォルト ('inline' | 'overlay')
        },

        /** 色設定 */
        COLORS: {
            DEFAULT_BG: 'var(--bg-color)',                    // デフォルト背景色
            DEFAULT_BORDER: 'var(--border-color)',                // デフォルト枠線色
            DEFAULT_TEXT: 'var(--text-color)',        // デフォルト文字色
            SELECTED_BORDER: 'var(--primary-color)', // 選択時枠線色
            CONNECTION_DEFAULT: 'var(--border-color)',            // 接続線デフォルト色
            CONNECTION_SELECTED: 'var(--primary-color)' // 接続線選択時色
        }
    },

    // =====================================================
    // エディタ設定
    // =====================================================
    EDITOR: {
        DEBOUNCE_WAIT: 500,      // デバウンス待機時間（ms）
        MAX_IMAGE_WIDTH: 500,    // 画像の最大幅（px）

        /** スクロール設定 */
        SCROLL: {
            BEHAVIOR: 'smooth',          // スクロール動作 ('smooth' | 'auto')
            BLOCK_HEADING: 'start',      // 見出しジャンプ時の垂直配置 ('start' | 'center' | 'end' | 'nearest')
            BLOCK_DEFAULT: 'start',      // デフォルトの垂直配置
            SCROLL_MARGIN_TOP: 16        // スクロール時の上部余白（px）
        },

        /** エラーメッセージ */
        ERRORS: {
            CONTAINER_NOT_FOUND: 'エディタコンテナが見つかりません',
        },

        /** デフォルトコンテンツ */
        DEFAULTS: {
            CONTENT: '<h1>ここにタイトルを入力...</h1><p>本文をここに入力してください。</p>',
        },

        /** 
         * 文字色用カラーパレット
         * 1行目左上がnull = デフォルト色に戻す
         */
        TEXT_COLORS: [
            { color: null, name: 'デフォルト' },
            { color: '#abb1b5', name: 'フォッグ' },
            { color: '#946c45', name: 'カフェオレ' },
            { color: '#f39800', name: 'マリーゴールド' },
            { color: '#e9bc00', name: 'トパーズ' },
            { color: '#578a3d', name: 'アイビーグリーン' },
            { color: '#0068b7', name: 'コバルトブルー' },
            { color: '#5a4498', name: 'バイオレット' },
            { color: '#dc6b9a', name: 'コスモス' },
            { color: '#ea5550', name: 'ポピーレッド' }
        ],

        /** 
         * ハイライト色用カラーパレット
         * 1行目左上がnull = クリア/透明
         */
        HIGHLIGHT_COLORS: [
            { color: null, name: 'クリア' },
            { color: '#efefef', name: 'シルバーホワイト' },
            { color: '#f6e5cc', name: 'エクルベージュ' },
            { color: '#fbd8b5', name: 'ピーチ' },
            { color: '#fff3b8', name: 'クリームイエロー' },
            { color: '#f0f6da', name: 'ホワイトリリー' },
            { color: '#bbdbf3', name: 'フロスティブルー' },
            { color: '#d1baba', name: 'ライラック' },
            { color: '#e5c1cd', name: 'ローズドラジェ' },
            { color: '#fbdac8', name: 'シェルピンク' }
        ]
    },

    // =====================================================
    // アプリケーション共通設定
    // =====================================================
    APP: {
        NAME: 'Tsumugi',
        VERSION: '1.0.0'
    },

    // =====================================================
    // キーボードショートカット設定
    // =====================================================
    /**
     * カスタマイズ可能なショートカットキーのマスター定義
     */
    SHORTCUTS: [
        // --- 基本操作 ---
        {
            id: 'app:save',
            label: '保存',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 's', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'app:search',
            label: '検索パネル表示',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 'f', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'app:replace',
            label: '置換パネル表示',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 'h', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'app:findNext',
            label: '次を検索',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 'F3', ctrlKey: false, shiftKey: false, altKey: false }
        },
        {
            id: 'app:findPrev',
            label: '前を検索',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 'F3', ctrlKey: false, shiftKey: true, altKey: false }
        },
        {
            id: 'app:openSettings',
            label: '設定画面表示',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: ',', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'app:toggleLock',
            label: '編集ロック切替',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 'l', ctrlKey: true, shiftKey: false, altKey: true }
        },
        {
            id: 'app:openFile',
            label: 'ファイルを開く',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 'o', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'app:exportHtml',
            label: 'HTMLエクスポート',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 'h', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'app:exportPdf',
            label: 'PDFエクスポート',
            category: 'app',
            categoryLabel: '基本操作',
            scope: 'global',
            defaultKey: { key: 'p', ctrlKey: true, shiftKey: false, altKey: false }
        },

        // --- アウトライン操作 ---
        {
            id: 'outline:promote',
            label: '見出しレベルを上げる',
            category: 'outline',
            categoryLabel: 'アウトライン操作',
            scope: 'outline',
            defaultKey: { key: 'ArrowLeft', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'outline:demote',
            label: '見出しレベルを下げる',
            category: 'outline',
            categoryLabel: 'アウトライン操作',
            scope: 'outline',
            defaultKey: { key: 'ArrowRight', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'outline:moveUp',
            label: '上へ移動',
            category: 'outline',
            categoryLabel: 'アウトライン操作',
            scope: 'outline',
            defaultKey: { key: 'ArrowUp', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'outline:moveDown',
            label: '下へ移動',
            category: 'outline',
            categoryLabel: 'アウトライン操作',
            scope: 'outline',
            defaultKey: { key: 'ArrowDown', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'outline:toggleSidebar',
            label: 'サイドバー開閉',
            category: 'outline',
            categoryLabel: 'アウトライン操作',
            scope: 'global',
            defaultKey: { key: 's', ctrlKey: false, shiftKey: false, altKey: true }
        },
        {
            id: 'outline:toggleLayerMode',
            label: '表示・レイヤー管理切替',
            category: 'outline',
            categoryLabel: 'アウトライン操作',
            scope: 'global',
            defaultKey: { key: 'l', ctrlKey: false, shiftKey: false, altKey: true }
        },

        // --- エディタ書式 ---
        {
            id: 'editor:bold',
            label: '太字',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'b', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:italic',
            label: '斜体',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'i', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:underline',
            label: '下線',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'u', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:strike',
            label: '取り消し線',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'x', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:code',
            label: 'インラインコード',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'e', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:box',
            label: '囲み枠 (ボックス)',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'c', ctrlKey: true, shiftKey: false, altKey: true }
        },
        {
            id: 'editor:blockquote',
            label: '引用ブロック',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'b', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:clearFormatting',
            label: '書式のクリア',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: '\\', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:horizontalRule',
            label: '水平線 (区切り線)',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: '-', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:ruby',
            label: 'ルビ入力パネル',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'r', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:link',
            label: 'リンク設定パネル',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'k', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:comment',
            label: 'コメント追加パネル',
            category: 'editorFormat',
            categoryLabel: 'エディタ書式',
            scope: 'editor',
            defaultKey: { key: 'm', ctrlKey: true, shiftKey: false, altKey: true }
        },

        // --- 見出し ---
        {
            id: 'editor:heading1',
            label: '見出し 1',
            category: 'editorHeading',
            categoryLabel: '見出し',
            scope: 'editor',
            defaultKey: { key: '1', ctrlKey: true, shiftKey: false, altKey: true }
        },
        {
            id: 'editor:heading2',
            label: '見出し 2',
            category: 'editorHeading',
            categoryLabel: '見出し',
            scope: 'editor',
            defaultKey: { key: '2', ctrlKey: true, shiftKey: false, altKey: true }
        },
        {
            id: 'editor:heading3',
            label: '見出し 3',
            category: 'editorHeading',
            categoryLabel: '見出し',
            scope: 'editor',
            defaultKey: { key: '3', ctrlKey: true, shiftKey: false, altKey: true }
        },
        {
            id: 'editor:heading4',
            label: '見出し 4',
            category: 'editorHeading',
            categoryLabel: '見出し',
            scope: 'editor',
            defaultKey: { key: '4', ctrlKey: true, shiftKey: false, altKey: true }
        },
        {
            id: 'editor:paragraph',
            label: '通常テキスト (段落)',
            category: 'editorHeading',
            categoryLabel: '見出し',
            scope: 'editor',
            defaultKey: { key: '0', ctrlKey: true, shiftKey: false, altKey: true }
        },

        // --- リスト・インデント ---
        {
            id: 'editor:bulletList',
            label: '箇条書きリスト',
            category: 'editorList',
            categoryLabel: 'リスト・インデント',
            scope: 'editor',
            defaultKey: { key: '8', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:orderedList',
            label: '番号付きリスト',
            category: 'editorList',
            categoryLabel: 'リスト・インデント',
            scope: 'editor',
            defaultKey: { key: '7', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:taskList',
            label: 'チェックリスト',
            category: 'editorList',
            categoryLabel: 'リスト・インデント',
            scope: 'editor',
            defaultKey: { key: '9', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:indent',
            label: '字下げ (インデント)',
            category: 'editorList',
            categoryLabel: 'リスト・インデント',
            scope: 'editor',
            defaultKey: { key: 'Tab', ctrlKey: false, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:outdent',
            label: '字上げ (インデント解除)',
            category: 'editorList',
            categoryLabel: 'リスト・インデント',
            scope: 'editor',
            defaultKey: { key: 'Tab', ctrlKey: false, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:alignLeft',
            label: '左揃え',
            category: 'editorList',
            categoryLabel: 'リスト・インデント',
            scope: 'editor',
            defaultKey: { key: 'l', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:alignCenter',
            label: '中央揃え',
            category: 'editorList',
            categoryLabel: 'リスト・インデント',
            scope: 'editor',
            defaultKey: { key: 'e', ctrlKey: true, shiftKey: true, altKey: false }
        },
        {
            id: 'editor:alignRight',
            label: '右揃え',
            category: 'editorList',
            categoryLabel: 'リスト・インデント',
            scope: 'editor',
            defaultKey: { key: 'r', ctrlKey: true, shiftKey: true, altKey: false }
        },

        // --- 履歴操作 ---
        {
            id: 'editor:undo',
            label: '元に戻す (Undo)',
            category: 'editorHistory',
            categoryLabel: '履歴操作',
            scope: 'editor',
            defaultKey: { key: 'z', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'editor:redo',
            label: 'やり直す (Redo)',
            category: 'editorHistory',
            categoryLabel: '履歴操作',
            scope: 'editor',
            defaultKey: { key: 'y', ctrlKey: true, shiftKey: false, altKey: false }
        },

        // --- フローチャート ---
        {
            id: 'flowchart:boxSelect',
            label: '範囲選択・複数選択',
            category: 'flowchart',
            categoryLabel: 'フローチャート',
            scope: 'flowchart',
            isMouseModifier: true,
            fixedSuffix: 'ドラッグ / クリック',
            defaultKey: { key: '', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'flowchart:toggle',
            label: 'フローチャート開閉',
            category: 'flowchart',
            categoryLabel: 'フローチャート',
            scope: 'global',
            defaultKey: { key: 'f', ctrlKey: false, shiftKey: false, altKey: true }
        },
        {
            id: 'flowchart:zoomIn',
            label: '拡大 (ズームイン)',
            category: 'flowchart',
            categoryLabel: 'フローチャート',
            scope: 'flowchart',
            defaultKey: { key: '=', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'flowchart:zoomOut',
            label: '縮小 (ズームアウト)',
            category: 'flowchart',
            categoryLabel: 'フローチャート',
            scope: 'flowchart',
            defaultKey: { key: '-', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'flowchart:fitView',
            label: '全体表示 (フィット)',
            category: 'flowchart',
            categoryLabel: 'フローチャート',
            scope: 'flowchart',
            defaultKey: { key: '0', ctrlKey: true, shiftKey: false, altKey: false }
        },
        {
            id: 'flowchart:modeSelect',
            label: '選択モード切替',
            category: 'flowchart',
            categoryLabel: 'フローチャート',
            scope: 'flowchart',
            defaultKey: { key: '1', ctrlKey: false, shiftKey: false, altKey: true }
        },
        {
            id: 'flowchart:modeConnect',
            label: '接続モード切替',
            category: 'flowchart',
            categoryLabel: 'フローチャート',
            scope: 'flowchart',
            defaultKey: { key: '2', ctrlKey: false, shiftKey: false, altKey: true }
        },
        {
            id: 'flowchart:deleteSelected',
            label: '選択アイテム削除',
            category: 'flowchart',
            categoryLabel: 'フローチャート',
            scope: 'flowchart',
            defaultKey: { key: 'Delete', ctrlKey: false, shiftKey: false, altKey: false }
        }
    ]
};
