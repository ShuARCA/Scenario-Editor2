import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SettingsManager } from '../src/ui/SettingsManager.js';
import { ViewerExporter } from '../src/storage/ViewerExporter.js';

describe('スクロールバー色設定 (SettingsManager & ViewerExporter)', () => {
    let settingsManager;
    let rootEl;
    let editorEl;
    let selectEl;
    let swatchEl;

    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';

        rootEl = document.documentElement;
        rootEl.removeAttribute('style');

        editorEl = document.createElement('div');
        editorEl.id = 'editor';
        document.body.appendChild(editorEl);

        const mainContent = document.createElement('div');
        mainContent.id = 'main-content';
        document.body.appendChild(mainContent);

        const editorContainer = document.createElement('div');
        editorContainer.id = 'editor-container';
        document.body.appendChild(editorContainer);

        // UI要素
        selectEl = document.createElement('select');
        selectEl.id = 'scrollbar-color-type';
        const optDefault = document.createElement('option');
        optDefault.value = 'default';
        const optCustom = document.createElement('option');
        optCustom.value = 'custom';
        selectEl.appendChild(optDefault);
        selectEl.appendChild(optCustom);
        document.body.appendChild(selectEl);

        swatchEl = document.createElement('span');
        swatchEl.id = 'scrollbar-custom-color';
        swatchEl.className = 'color-swatch hidden';
        swatchEl.style.setProperty('--swatch-color', '#52525b80');
        swatchEl.dataset.color = '#52525b80';
        document.body.appendChild(swatchEl);

        settingsManager = new SettingsManager({ skipDomInit: true });
    });

    afterEach(() => {
        document.body.innerHTML = '';
        rootEl.removeAttribute('style');
    });

    it('初期設定でスクロールバー設定のデフォルト値が保持されていること', () => {
        const settings = settingsManager.getSettings();
        expect(settings.scrollbarColorType).toBe('default');
        expect(settings.customScrollbarColor).toBe('#578a3dff');
    });

    it('カスタム選択時に現在のプライマリーカラー (A=100) が初期値としてセットされること', () => {
        // プライマリーカラーを #0d9488 に設定
        settingsManager.settings.primaryColor = '#0d9488';
        settingsManager._onSelectCustomScrollbar();

        expect(settingsManager.settings.customScrollbarColor).toBe('#0d9488ff');
        expect(swatchEl.dataset.color).toBe('#0d9488ff');
        expect(swatchEl.style.getPropertyValue('--swatch-color')).toBe('#0d9488ff');
    });

    it('ライトモード時のデフォルトスクロールバー色が #d1d5db と #9ca3af であること', () => {
        settingsManager.settings.theme = 'light';
        settingsManager.settings.scrollbarColorType = 'default';
        settingsManager.applySettings();

        expect(rootEl.style.getPropertyValue('--scrollbar-thumb-color')).toBe('#d1d5db');
        expect(rootEl.style.getPropertyValue('--scrollbar-thumb-hover-color')).toBe('#9ca3af');
    });

    it('ダークモード時のデフォルトスクロールバー色が今より暗い色 (#52525b と #71717a) に変更されていること', () => {
        settingsManager.settings.theme = 'dark';
        settingsManager.settings.scrollbarColorType = 'default';
        settingsManager.applySettings();

        expect(rootEl.style.getPropertyValue('--scrollbar-thumb-color')).toBe('#52525b');
        expect(rootEl.style.getPropertyValue('--scrollbar-thumb-hover-color')).toBe('#71717a');
    });

    it('カスタム設定時に指定した色（透明度あり）が適用されること', () => {
        const customColor = '#3b82f680';
        settingsManager.settings.scrollbarColorType = 'custom';
        settingsManager.settings.customScrollbarColor = customColor;
        settingsManager.applySettings();

        expect(rootEl.style.getPropertyValue('--scrollbar-thumb-color')).toBe(customColor);
        expect(rootEl.style.getPropertyValue('--scrollbar-thumb-hover-color')).toBe(`color-mix(in srgb, ${customColor} 80%, black)`);
    });

    it('UIでカスタム選択時にスウォッチが表示され、デフォルト選択時に非表示になること', () => {
        // 初期状態は hidden
        expect(swatchEl.classList.contains('hidden')).toBe(true);

        settingsManager._toggleScrollbarCustomColorVisibility(true);
        expect(swatchEl.classList.contains('hidden')).toBe(false);

        settingsManager._toggleScrollbarCustomColorVisibility(false);
        expect(swatchEl.classList.contains('hidden')).toBe(true);
    });

    it('_populateFormFields で設定値がUIに正しく反映されること', () => {
        settingsManager.settings.scrollbarColorType = 'custom';
        settingsManager.settings.customScrollbarColor = '#10b981aa';

        settingsManager._populateFormFields();

        expect(selectEl.value).toBe('custom');
        expect(swatchEl.classList.contains('hidden')).toBe(false);
        expect(swatchEl.dataset.color).toBe('#10b981aa');
        expect(swatchEl.style.getPropertyValue('--swatch-color')).toBe('#10b981aa');
    });

    it('_collectFormData でUIの値が設定に収集されること', () => {
        selectEl.value = 'custom';
        swatchEl.dataset.color = '#ef444499';

        settingsManager._collectFormData();

        expect(settingsManager.settings.scrollbarColorType).toBe('custom');
        expect(settingsManager.settings.customScrollbarColor).toBe('#ef444499');
    });

    it('importSettings / getSettings でカスタムスクロールバー設定が正しく保持・復元されること', () => {
        settingsManager.importSettings({
            scrollbarColorType: 'custom',
            customScrollbarColor: '#a855f7c0'
        });

        const settings = settingsManager.getSettings();
        expect(settings.scrollbarColorType).toBe('custom');
        expect(settings.customScrollbarColor).toBe('#a855f7c0');

        // DOMにも即時反映されていること
        expect(rootEl.style.getPropertyValue('--scrollbar-thumb-color')).toBe('#a855f7c0');
    });

    it('ViewerExporter でスクロールバーのCSS変数が正しくエクスポートされること', () => {
        const exporter = new ViewerExporter({
            editorCore: {},
            flowchartApp: null,
            settingsManager: {
                getSettings: () => ({
                    theme: 'dark',
                    scrollbarColorType: 'custom',
                    customScrollbarColor: '#e11d4880'
                })
            }
        });

        const layoutCtx = exporter._getLayoutContext();
        expect(layoutCtx.cssVariables).toContain('--scrollbar-thumb-color: #e11d4880;');
        expect(layoutCtx.cssVariables).toContain('--scrollbar-thumb-hover-color: color-mix(in srgb, #e11d4880 80%, black);');
    });

    it('ViewerExporter でデフォルト・ダークモードのスクロールバー色が反映されること', () => {
        const exporter = new ViewerExporter({
            editorCore: {},
            flowchartApp: null,
            settingsManager: {
                getSettings: () => ({
                    theme: 'dark',
                    scrollbarColorType: 'default'
                })
            }
        });

        const layoutCtx = exporter._getLayoutContext();
        expect(layoutCtx.cssVariables).toContain('--scrollbar-thumb-color: #52525b;');
        expect(layoutCtx.cssVariables).toContain('--scrollbar-thumb-hover-color: #71717a;');
    });

    it('ViewerExporter の _buildViewerScript に initScrollbars が含まれること', () => {
        const exporter = new ViewerExporter({
            editorCore: {},
            flowchartApp: null,
            settingsManager: {
                getSettings: () => ({ theme: 'light' })
            }
        });

        const script = exporter._buildViewerScript({ includeFlowchart: false });
        expect(script).toContain('function initScrollbars()');
        expect(script).toContain('initScrollbars();');
    });
});
