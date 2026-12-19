import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { copyBoxSequence, COPY_SEQUENCE_DELAY_MS } from '../src/extensions/BoxExtension.js';
import { ViewerExporter } from '../src/storage/ViewerExporter.js';

function createBoxElement({ titleStyle = 'inside', title = '見出しタイトル', body = '本文テキスト' } = {}) {
    const box = document.createElement('div');
    box.className = 'box-container box';
    if (titleStyle !== null) {
        box.setAttribute('data-title-style', titleStyle);
    }

    const controls = document.createElement('div');
    controls.className = 'box-controls';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'box-control-btn box-copy-btn';
    controls.appendChild(copyBtn);
    box.appendChild(controls);

    const wrapper = document.createElement('div');
    wrapper.className = 'box-content-wrapper';

    if (title !== null) {
        const titleEl = document.createElement('div');
        titleEl.className = 'box-title';
        titleEl.textContent = title;
        wrapper.appendChild(titleEl);
    }

    if (body !== null) {
        const bodyEl = document.createElement('div');
        bodyEl.className = 'box-body';
        bodyEl.textContent = body;
        wrapper.appendChild(bodyEl);
    }

    box.appendChild(wrapper);
    return { box, copyBtn };
}

describe('copyBoxSequence (BoxExtension)', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        document.body.innerHTML = '';
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        document.body.innerHTML = '';
    });

    it('タイトル表示が inside の場合、タイトル → 待機 → 本文の順で連続コピーされること', async () => {
        const { box } = createBoxElement({
            titleStyle: 'inside',
            title: 'ボックスタイトル',
            body: 'ボックス本文'
        });
        const writeText = vi.fn().mockResolvedValue(undefined);

        const promise = copyBoxSequence(box, { titleStyle: 'inside', writeText });

        await Promise.resolve();
        expect(writeText).toHaveBeenCalledTimes(1);
        expect(writeText).toHaveBeenNthCalledWith(1, 'ボックスタイトル');

        await vi.advanceTimersByTimeAsync(COPY_SEQUENCE_DELAY_MS);
        const result = await promise;

        expect(result).toBe(true);
        expect(writeText).toHaveBeenCalledTimes(2);
        expect(writeText).toHaveBeenNthCalledWith(2, 'ボックス本文');
    });

    it('タイトル表示が on-border の場合、タイトル → 本文の順で連続コピーされること', async () => {
        const { box } = createBoxElement({
            titleStyle: 'on-border',
            title: '枠線上タイトル',
            body: '枠線上本文'
        });
        const writeText = vi.fn().mockResolvedValue(undefined);

        const promise = copyBoxSequence(box, { titleStyle: 'on-border', writeText });
        await vi.advanceTimersByTimeAsync(COPY_SEQUENCE_DELAY_MS);
        const result = await promise;

        expect(result).toBe(true);
        expect(writeText.mock.calls).toEqual([
            ['枠線上タイトル'],
            ['枠線上本文']
        ]);
    });

    it('タイトル表示が none の場合、タイトルコピーを行わず本文のみ即座にコピーされること', async () => {
        const { box } = createBoxElement({
            titleStyle: 'none',
            title: '非表示タイトル',
            body: '本文のみ'
        });
        const writeText = vi.fn().mockResolvedValue(undefined);

        const result = await copyBoxSequence(box, { titleStyle: 'none', writeText });

        expect(result).toBe(true);
        expect(writeText).toHaveBeenCalledTimes(1);
        expect(writeText).toHaveBeenCalledWith('本文のみ');
    });

    it('titleStyle未指定かつ data-title-style 未設定の場合は none 扱いとなり本文のみコピーされること', async () => {
        const { box } = createBoxElement({
            titleStyle: null,
            title: 'タイトル',
            body: '本文'
        });
        const writeText = vi.fn().mockResolvedValue(undefined);

        const result = await copyBoxSequence(box, { writeText });

        expect(result).toBe(true);
        expect(writeText).toHaveBeenCalledTimes(1);
        expect(writeText).toHaveBeenCalledWith('本文');
    });

    it('タイトルが空文字または空白のみの場合、タイトルコピーをスキップして本文のみコピーされること', async () => {
        const { box } = createBoxElement({
            titleStyle: 'inside',
            title: '   \n  ',
            body: '本文テキスト'
        });
        const writeText = vi.fn().mockResolvedValue(undefined);

        const result = await copyBoxSequence(box, { titleStyle: 'inside', writeText });

        expect(result).toBe(true);
        expect(writeText).toHaveBeenCalledTimes(1);
        expect(writeText).toHaveBeenCalledWith('本文テキスト');
    });

    it('タイトルコピーが一時的に失敗しても、警告を出した上で本文コピーを続行すること', async () => {
        const { box } = createBoxElement({
            titleStyle: 'inside',
            title: 'タイトル',
            body: '本文'
        });
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const writeText = vi.fn()
            .mockRejectedValueOnce(new Error('clipboard busy'))
            .mockResolvedValueOnce(undefined);

        const result = await copyBoxSequence(box, { titleStyle: 'inside', writeText });

        expect(result).toBe(true);
        expect(warnSpy).toHaveBeenCalledTimes(1);
        expect(writeText).toHaveBeenCalledTimes(2);
        expect(writeText).toHaveBeenNthCalledWith(1, 'タイトル');
        expect(writeText).toHaveBeenNthCalledWith(2, '本文');

        warnSpy.mockRestore();
    });

    it('box-body が存在しない場合は false を返しコピーを実行しないこと', async () => {
        const { box } = createBoxElement({
            titleStyle: 'inside',
            title: 'タイトル',
            body: null
        });
        const writeText = vi.fn().mockResolvedValue(undefined);

        const result = await copyBoxSequence(box, { titleStyle: 'inside', writeText });

        expect(result).toBe(false);
        expect(writeText).not.toHaveBeenCalled();
    });
});

describe('ViewerExporter initBoxCopy (エクスポートHTMLビューア)', () => {
    let originalClipboard;

    beforeEach(() => {
        vi.useFakeTimers();
        document.body.innerHTML = '';
        originalClipboard = navigator.clipboard;
    });

    afterEach(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: originalClipboard,
            configurable: true
        });
        vi.clearAllTimers();
        vi.useRealTimers();
        document.body.innerHTML = '';
    });

    function mountInitBoxCopy() {
        const exporter = new ViewerExporter({});
        const script = exporter._buildViewerScript({});
        const match = script.match(/function initBoxCopy\(\) \{[\s\S]*?\n    \}\n\n    function initScrollbars/);
        expect(match).not.toBeNull();
        const fnBody = match[0].replace(/\n\n    function initScrollbars$/, '');
        const run = new Function('CONFIG', `${fnBody}\ninitBoxCopy();`);
        run({ viewerIcons: { COPY: '', CHECK: '' } });
    }

    it('出力スクリプトの構文が正しく、タイトル表示ありで連続コピーされること', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText },
            configurable: true
        });

        const editor = document.createElement('div');
        editor.id = 'editor';
        const { box, copyBtn } = createBoxElement({
            titleStyle: 'on-border',
            title: '出力タイトル',
            body: '出力本文'
        });
        editor.appendChild(box);
        document.body.appendChild(editor);

        mountInitBoxCopy();

        copyBtn.click();
        await Promise.resolve();
        expect(writeText).toHaveBeenCalledTimes(1);
        expect(writeText).toHaveBeenNthCalledWith(1, '出力タイトル');

        await vi.advanceTimersByTimeAsync(COPY_SEQUENCE_DELAY_MS);
        await Promise.resolve();

        expect(writeText).toHaveBeenCalledTimes(2);
        expect(writeText).toHaveBeenNthCalledWith(2, '出力本文');
        expect(copyBtn.classList.contains('copied')).toBe(true);
    });

    it('出力スクリプトで data-title-style="none" の場合は本文のみコピーされること', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText },
            configurable: true
        });

        const editor = document.createElement('div');
        editor.id = 'editor';
        const { box, copyBtn } = createBoxElement({
            titleStyle: 'none',
            title: '非表示タイトル',
            body: '出力本文のみ'
        });
        editor.appendChild(box);
        document.body.appendChild(editor);

        mountInitBoxCopy();

        copyBtn.click();
        await Promise.resolve();
        await Promise.resolve();

        expect(writeText).toHaveBeenCalledTimes(1);
        expect(writeText).toHaveBeenCalledWith('出力本文のみ');
    });

    it('出力スクリプトで連打してもコピー処理が多重実行されないこと', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText },
            configurable: true
        });

        const editor = document.createElement('div');
        editor.id = 'editor';
        const { box, copyBtn } = createBoxElement({
            titleStyle: 'inside',
            title: 'タイトル',
            body: '本文'
        });
        editor.appendChild(box);
        document.body.appendChild(editor);

        mountInitBoxCopy();

        copyBtn.click();
        copyBtn.click();
        await vi.advanceTimersByTimeAsync(COPY_SEQUENCE_DELAY_MS);
        await Promise.resolve();

        expect(writeText.mock.calls).toEqual([
            ['タイトル'],
            ['本文']
        ]);
    });
});
