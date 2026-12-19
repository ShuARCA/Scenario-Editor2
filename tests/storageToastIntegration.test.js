import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ToastNotification } from '../src/ui/ToastNotification.js';
import { StorageManager } from '../src/storage/StorageManager.js';
import { ViewerExporter } from '../src/storage/ViewerExporter.js';
import { PdfExportModal } from '../src/ui/PdfExportModal.js';

describe('Storage & Export Toast Notification Integration', () => {
    let toastNotification;
    let mockToastShow;

    beforeEach(() => {
        // グローバルの JSZip モック
        global.JSZip = class MockJSZip {
            constructor() {
                this.files = {};
            }
            static loadAsync() {
                return Promise.resolve(new MockJSZip());
            }
            file() { return this; }
            folder() { return this; }
            async generateAsync() { return new Blob(['dummy']); }
        };

        document.body.innerHTML = `
            <div id="filename">無題のドキュメント</div>
            <div id="saveBtn"></div>
            <div id="save-menu" class="hidden"></div>
            <div id="loadBtn"></div>
            <div id="load-menu" class="hidden"></div>
            <div id="pdf-export-modal" class="hidden">
                <button id="close-pdf-export-btn"></button>
                <button id="exec-pdf-export-btn">エクスポート実行</button>
                <select id="pdf-page-size"><option value="a4">A4</option></select>
                <select id="pdf-color-mode"><option value="color">カラー</option></select>
                <select id="pdf-comment-display"><option value="show">表示</option></select>
                <select id="pdf-page-number"><option value="show">表示</option></select>
                <select id="pdf-page-break"><option value="continuous">連続</option></select>
                <div id="pdf-bg-crop-container">
                    <div id="pdf-crop-area" style="width: 240px; height: 340px;">
                        <img id="pdf-crop-image" src="" />
                    </div>
                </div>
                <button id="pdf-reset-crop-btn"></button>
            </div>
        `;

        toastNotification = new ToastNotification();
        mockToastShow = vi.spyOn(toastNotification, 'show');
    });

    afterEach(() => {
        if (toastNotification) {
            toastNotification.destroy();
        }
        document.body.innerHTML = '';
        vi.restoreAllMocks();
    });

    it('StorageManager._processLoadedFile 完了時に「読み込みが完了しました」通知が表示されること', async () => {
        const mockEditorCore = { setContent: vi.fn() };
        const mockFlowchartApp = { setData: vi.fn(), shapes: new Map(), connections: [] };
        const mockSettingsManager = { getSettings: () => ({}), importSettings: vi.fn() };
        const mockColorPicker = { getCustomColors: () => ({ text: [], highlight: [] }) };

        const storageManager = new StorageManager(
            mockEditorCore,
            mockColorPicker,
            mockFlowchartApp,
            mockSettingsManager
        );
        storageManager.setToastNotification(toastNotification);

        // ZipHandler などの復元メソッドをモック
        vi.spyOn(storageManager.zipHandler, 'loadAsync').mockResolvedValue();
        vi.spyOn(storageManager, '_restoreEditorContent').mockResolvedValue();
        vi.spyOn(storageManager, '_restoreFlowchartData').mockResolvedValue();

        const dummyFile = new File(['dummy'], 'test.zip', { type: 'application/zip' });
        await storageManager._processLoadedFile(dummyFile);

        expect(mockToastShow).toHaveBeenCalledWith('読み込みが完了しました', 'success');
    });

    it('StorageManager._saveWithFilePicker 完了時に「保存が完了しました」通知が表示されること', async () => {
        const mockEditorCore = { getContent: () => '<p>test</p>' };
        const mockFlowchartApp = { shapes: new Map(), connections: [] };
        const mockSettingsManager = { getSettings: () => ({}) };
        const mockColorPicker = { getCustomColors: () => ({ text: [], highlight: [] }) };

        const storageManager = new StorageManager(
            mockEditorCore,
            mockColorPicker,
            mockFlowchartApp,
            mockSettingsManager
        );
        storageManager.setToastNotification(toastNotification);

        const mockWritable = {
            write: vi.fn().mockResolvedValue(),
            close: vi.fn().mockResolvedValue()
        };
        const mockFileHandle = {
            name: 'test.zip',
            createWritable: vi.fn().mockResolvedValue(mockWritable)
        };
        window.showSaveFilePicker = vi.fn().mockResolvedValue(mockFileHandle);

        const dummyBlob = new Blob(['dummy content']);
        await storageManager._saveWithFilePicker(dummyBlob);

        expect(mockToastShow).toHaveBeenCalledWith('保存が完了しました', 'success');
    });

    it('StorageManager.importPdf 完了時に「インポートが完了しました」通知が表示されること', async () => {
        const mockEditorCore = { setContent: vi.fn() };
        const mockFlowchartApp = { shapes: new Map(), connections: [] };
        const mockSettingsManager = { getSettings: () => ({}) };
        const mockColorPicker = { getCustomColors: () => ({ text: [], highlight: [] }) };

        const storageManager = new StorageManager(
            mockEditorCore,
            mockColorPicker,
            mockFlowchartApp,
            mockSettingsManager
        );
        storageManager.setToastNotification(toastNotification);

        const dummyFile = new File(['pdf-data'], 'sample.pdf', { type: 'application/pdf' });
        storageManager.supportsFileSystemAccess = true;
        window.showOpenFilePicker = vi.fn().mockResolvedValue([{
            getFile: vi.fn().mockResolvedValue(dummyFile)
        }]);

        vi.spyOn(storageManager.pdfImporter, 'importFromFile').mockResolvedValue('<p>PDF Content</p>');

        await storageManager.importPdf();

        expect(mockToastShow).toHaveBeenCalledWith('インポートが完了しました', 'success');
    });

    it('ViewerExporter.export 完了時に「エクスポートが完了しました」通知が表示されること', async () => {
        const mockEditorCore = { getContent: () => '<p>Content</p>' };
        const mockFlowchartApp = { shapes: new Map(), connections: [] };
        const mockSettingsManager = { getSettings: () => ({}) };
        const mockCustomCssManager = { getAppliedCss: () => '' };
        const mockOutlineManager = { getHeadings: () => [] };

        const viewerExporter = new ViewerExporter({
            editorCore: mockEditorCore,
            flowchartApp: mockFlowchartApp,
            settingsManager: mockSettingsManager,
            customCssManager: mockCustomCssManager,
            outlineManager: mockOutlineManager,
            toastNotification
        });

        // HTML構築とダウンロード処理をモック
        vi.spyOn(viewerExporter, '_buildHtml').mockResolvedValue('<html><body>Exported</body></html>');
        vi.spyOn(viewerExporter, '_downloadHtml').mockResolvedValue();

        await viewerExporter.export('テスト文書', 'test');

        expect(mockToastShow).toHaveBeenCalledWith('エクスポートが完了しました', 'success');
    });

    it('PdfExportModal._executeExport 完了時に「エクスポートが完了しました」通知が表示されること', async () => {
        const mockEditorCore = { getContent: () => '<p>Content</p>' };
        const mockSettingsManager = { getSettings: () => ({ editorBgColor: '#ffffff' }) };
        const mockCommentManager = { comments: [] };
        const mockOutlineManager = { getHeadings: () => [] };

        const pdfExportModal = new PdfExportModal(
            mockEditorCore,
            mockSettingsManager,
            mockCommentManager,
            mockOutlineManager
        );
        pdfExportModal.setToastNotification(toastNotification);

        vi.spyOn(pdfExportModal.pdfExporter, 'export').mockResolvedValue();
        vi.spyOn(pdfExportModal, 'hide').mockImplementation(() => {});

        await pdfExportModal._executeExport();

        expect(mockToastShow).toHaveBeenCalledWith('エクスポートが完了しました', 'success');
    });
});
