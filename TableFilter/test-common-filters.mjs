// Small DOM fixtures for the shared filter paths. Called by events/test-browser.mjs.
import assert from 'node:assert/strict';

const characters = [
    ['azusa', 'Azusa', 'trinity', 'JP', 'new'],
    ['swimsuit', 'Azusa (Swimsuit)', 'trinity', 'GL', 'new'],
    ['cycling', 'Shiroko (Cycling)', 'abydos', 'GL', 'rerun'],
    ['sakurako', 'Sakurako', 'trinity', 'GL', 'new'],
    ['seia', 'Seia', 'trinity', 'JP', 'new'],
    ['punctuation', 'Demo_[.*?] (Test-A)', 'abydos', 'GL', 'rerun'],
    ['japanese', '夏の学生', 'abydos', 'JP', 'new']
];
const gifts = [
    ['base', ['Azusa', 'Shiroko'], 3],
    ['variant', ['Azusa (Swimsuit)', 'Sakurako'], 3],
    ['seia', ['Seia'], 2],
    ['mixed', ['Azusa', 'Azusa (Swimsuit)'], 3],
    ['partial', ['Azusako'], 2],
    ['japanese', ['夏の学生'], 2],
    ['punctuation', ['Demo_[.*?] (Test-A)'], 3],
    ['empty', [], 2]
];
const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export function commonFilterFixture(target) {
    const controls = target === 'charactertable' ? ['school-trinity', 'school-abydos'] :
        target === 'bannertable' ? ['server-jp', 'server-gl', 'release-new', 'release-rerun'] : ['rarity-2', 'rarity-3'];
    const rows = target === 'gifttable' ? gifts.map(([id, names, rarity]) =>
        `<tr data-test-row="${id}" data-rarity="${rarity}"><td>${id}</td><td>${names.map(name => `<img src="${pixel}" alt="${escape(name)}">`).join('')}</td></tr>`
    ) : characters.map(([id, name, school, server, release]) => {
        const cells = target === 'bannertable' ? [name, ''] : ['', name];
        return `<tr data-test-row="${id}" data-school="${school}" data-server="${server.toLowerCase()}" data-release="${release}"><td>${escape(cells[0])}</td><td>${escape(cells[1])}</td></tr>`;
    });
    return `<!doctype html><meta charset="utf-8"><style>.hidden {display:none}</style>
<div id="table-filter" data-target="${target}" data-search-cell-index="${target === 'bannertable' ? 0 : 1}">
<div class="controls controls-search"></div><div class="controls">${controls.map(toggle => `<span data-toggle="${toggle}">${toggle}</span>`).join('')}</div></div>
<table id="${target}"><thead><tr><th>First</th><th>Second</th></tr></thead><tbody>${rows.join('')}</tbody></table>
<script>window.mw = {loader: {state: function() {}}};</script>
<script src="/events/upstream/jquery.js"></script>
<script>$('#${target}').data('tablesorter', {config: {sortList: []}});</script>
<script src="/tablefilter.js"></script><script>$(function() {window.filterTestReady = true;});</script>`;
}

export async function testCommonFilters({send, evaluate, origin}) {
    let run = 0;
    async function load(target, hash = '') {
        await send('Page.navigate', {url: `${origin}/filter-test/${target}?run=${++run}${hash}`});
        await evaluate(`new Promise((resolve, reject) => {
            const start = Date.now(); const timer = setInterval(() => {
                if (window.filterTestReady) { clearInterval(timer); resolve(true); }
                else if (Date.now() - start > 8000) { clearInterval(timer); reject(new Error('Filter initialization timeout')); }
            }, 25);
        })`);
    }
    const visible = () => evaluate(`Array.from(document.querySelectorAll('[data-test-row]')).filter(row => getComputedStyle(row).display !== 'none').map(row => row.dataset.testRow)`);
    const input = query => evaluate(`$('#table-search').trigger('focus').val(${JSON.stringify(query)}).trigger('input')`);
    const click = toggle => evaluate(`$('#table-search').trigger('blur'); $('[data-toggle="${toggle}"]').trigger('click')`);
    async function check(query, expected) {
        await input(query);
        assert.deepEqual(await visible(), expected, query);
    }
    const all = characters.map(row => row[0]);
    for (const target of ['charactertable', 'bannertable']) {
        console.log('Checking universal exclusions:', target);
        await load(target);
        for (const [query, expected] of [
            ['exclude:swimsuit', all.filter(id => id !== 'swimsuit')],
            ['EXCLUDE:ＳＷＩＭＳＵＩＴ', all.filter(id => id !== 'swimsuit')],
            ['exclude:"azusa (swimsuit)"', all.filter(id => id !== 'swimsuit')],
            ['azusa exclude:swimsuit', ['azusa']],
            ['exclude:azusa exclude:cycling', ['sakurako', 'seia', 'punctuation', 'japanese']],
            ['exclude:夏', all.filter(id => id !== 'japanese')],
            ['exclude:"[.*"', all.filter(id => id !== 'punctuation')],
            ['exclude:demo_[.*?]', all.filter(id => id !== 'punctuation')],
            ['exclude:test-a', all.filter(id => id !== 'punctuation')],
            ['exclude:trinity exclude:wappi', all],
            ['exclude:', all],
            ['exclude:""', all],
            ['exclude:"azusa (swimsuit)', all.filter(id => id !== 'swimsuit')],
            ['"azusa (swimsuit)"', ['swimsuit']],
            ['"[.*"', ['punctuation']],
            ['"exclude:azusa"', []]
        ]) await check(query, expected);
        await input('exclude:"azusa (swimsuit)" exclude:demo_[.*?]');
        const toggle = target === 'charactertable' ? 'school-trinity' : 'server-gl';
        await click(toggle);
        const expected = target === 'charactertable' ? ['azusa', 'sakurako', 'seia'] : ['cycling', 'sakurako'];
        assert.deepEqual(await visible(), expected, 'Toggles must preserve exclusions');
        assert((await evaluate(`$('#table-search').val()`)).includes('exclude:"azusa (swimsuit)"'));
        const hash = await evaluate('location.hash');
        await load(target, hash);
        assert.deepEqual(await visible(), expected, 'Saved URLs must restore exclusions and toggles');
        assert.equal(await evaluate(`$('[data-toggle="${toggle}"]').hasClass('active')`), true);
        await click(toggle);
        await check('', all);
        const keyword = target === 'charactertable' ? 'trinity' : 'new';
        await check(keyword + ' exclude:swimsuit', target === 'charactertable' ? ['azusa', 'sakurako', 'seia'] : ['azusa', 'sakurako', 'seia', 'japanese']);
        await load(target);
        await check('ᓀ‸ᓂ exclude:swimsuit', ['azusa']);
        await load(target);
        await check('azusa,swimsuit', ['swimsuit']);
        if (target === 'bannertable') {
            await check('wappi exclude:swimsuit', ['sakurako']);
        }
    }

    console.log('Checking universal exclusions: gifttable');
    await load('gifttable');
    const allGifts = gifts.map(row => row[0]);
    for (const [query, expected] of [
        ['exclude:swimsuit', ['base', 'seia', 'partial', 'japanese', 'punctuation', 'empty']],
        ['EXCLUDE:"Azusa (Swimsuit)"', ['base', 'seia', 'partial', 'japanese', 'punctuation', 'empty']],
        ['azusa exclude:swimsuit', ['base']],
        ['azusa sakurako', ['base', 'variant', 'mixed']],
        ['exclude:azusa exclude:夏', ['seia', 'punctuation', 'empty']],
        ['exclude:"[.*"', allGifts.filter(id => id !== 'punctuation')],
        ['exclude:', allGifts],
        ['exclude:""', allGifts],
        ['"Azusa (Swimsuit)"', ['variant', 'mixed']],
        ['"[.*"', ['punctuation']]
    ]) await check(query, expected);
    await check('azusa exclude:swimsuit', ['base']);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('img')).filter(img => img.style.borderWidth === '4px').map(img => img.alt)`), ['Azusa'], 'Only included gift matches should be highlighted');
    await click('rarity-3');
    assert.deepEqual(await visible(), ['base']);
    assert((await evaluate(`$('#table-search').val()`)).includes('exclude:swimsuit'));
    const giftHash = await evaluate(`'#' + encodeURIComponent(filtersToURI(tableFilters))`);
    await load('gifttable', giftHash);
    assert.deepEqual(await visible(), ['base'], 'Gift filter URLs must restore exclusions');
    await click('rarity-3');
    await check('', allGifts);
    assert.equal(await evaluate(`Array.from(document.querySelectorAll('img')).filter(img => img.style.borderWidth === '4px').length`), 0, 'Clearing filters must clear highlights');
    console.log('PASS: character, banner and gift exclusions; phrases, punctuation, Unicode, aliases, keywords, toggles, URLs and gift highlights.');
}

// Character rows with skill data as Module:SkillFilter writes it: data-targets (EX, Normal, Passive and Sub)
// and data-effects-<slot>, and the advanced filters' toggles. "nodata" is a character without skill data;
// the header row sits in tbody, as before tablesorter moves it.
const skillRows = [
    ['stunex', 'gehenna', 'MultiTarget,SingleTarget,,', {ex: 'Stun,Attack Decrease', passive: 'Attack Increase'}],
    ['stunnormal', 'trinity', 'SingleTarget,MultiTarget,,', {normal: 'Stun', sub: 'Defense Increase'}],
    ['healer', 'trinity', ',,,', {ex: 'Healing', normal: 'Healing', passive: 'Healing Increase'}],
    ['plain', 'gehenna', 'SingleTarget,SingleTarget,,', {}],
    ['nodata', 'trinity', null, {}]
];
const skillToggles = ['skill-ex', 'skill-normal', 'skill-passive', 'skill-sub', 'target-singletarget', 'target-multitarget',
    'effect-stun', 'effect-healing', 'effect-attackincrease', 'effect-defenseincrease'];

export function skillFilterFixture() {
    const rows = skillRows.map(([id, school, targets, effects]) => `<tr data-test-row="${id}" data-school="${school}"` +
        (targets === null ? '' : ` data-targets="${targets}"`) +
        Object.entries(effects).map(([slot, list]) => ` data-effects-${slot}="${escape(list)}"`).join('') +
        `><td></td><td>${id}</td></tr>`);
    return `<!doctype html><meta charset="utf-8"><style>.hidden {display:none}</style>
<div id="table-filter" data-target="charactertable"><div class="controls controls-search"></div>
<div class="controls"><span data-toggle="school-gehenna">gehenna</span><span data-toggle="school-trinity">trinity</span></div>
<div class="controls-advanced mw-collapsible mw-collapsed"><div class="mw-collapsible-content">
<div class="controls">${skillToggles.map(toggle => `<span data-toggle="${toggle}">${toggle}</span>`).join('')}</div></div></div></div>
<table id="charactertable"><tbody><tr data-test-row="header"><th></th><th>Name</th></tr>${rows.join('')}</tbody></table>
<script>window.mw = {loader: {state: function() {}, using: function() { return Promise.resolve(); }}};</script>
<script src="/events/upstream/jquery.js"></script>
<script>$('#charactertable').data('tablesorter', {config: {sortList: []}});
$.fn.makeCollapsible = function() { return this.each(function() { const $c = $(this);
    if (!$c.data('mw-collapsible')) $c.data('mw-collapsible', {expand: function() { $c.removeClass('mw-collapsed'); }}); }); };</script>
<script src="/tablefilter.js"></script><script>$(function() {window.filterTestReady = true;});</script>`;
}

export async function testSkillFilters({send, evaluate, origin}) {
    let run = 0;
    async function load(hash = '') {
        await send('Page.navigate', {url: `${origin}/filter-test/skills?run=${++run}${hash}`});
        await evaluate(`new Promise((resolve, reject) => {
            const start = Date.now(); const timer = setInterval(() => {
                if (window.filterTestReady) { clearInterval(timer); resolve(true); }
                else if (Date.now() - start > 8000) { clearInterval(timer); reject(new Error('Filter initialization timeout')); }
            }, 25);
        })`);
    }
    const visible = () => evaluate(`Array.from(document.querySelectorAll('[data-test-row]')).filter(row => getComputedStyle(row).display !== 'none').map(row => row.dataset.testRow)`);
    const select = toggles => evaluate(`$('#table-search').trigger('blur');
        $('#table-filter .controls > span.active').each(function() { $(this).trigger('click'); });
        ${JSON.stringify(toggles)}.forEach(toggle => $('[data-toggle="' + toggle + '"]').trigger('click'))`);
    console.log('Checking skill filters');
    await load();
    for (const [toggles, expected, message] of [
        [['effect-stun'], ['header', 'stunex', 'stunnormal'], 'An effect on any skill'],
        [['effect-stun', 'skill-ex'], ['header', 'stunex'], 'Skill type and effect on the same skill'],
        [['effect-stun', 'target-singletarget'], ['header'], 'Damage targets and effect on the same skill'],
        [['effect-stun', 'target-multitarget'], ['header', 'stunex', 'stunnormal'], 'Damage targets per skill'],
        [['effect-healing', 'effect-defenseincrease'], ['header', 'stunnormal', 'healer'], 'Any selected effect'],
        [['skill-ex', 'skill-sub', 'effect-defenseincrease'], ['header', 'stunnormal'], 'Any selected skill type'],
        [['skill-sub'], ['header', 'stunex', 'stunnormal', 'healer', 'plain'], 'Characters without skill data are hidden'],
        [['school-gehenna', 'effect-stun'], ['header', 'stunex'], 'Skill filters combine with the other toggles'],
        [[], ['header', 'stunex', 'stunnormal', 'healer', 'plain', 'nodata'], 'No filters']
    ]) {
        await select(toggles);
        assert.deepEqual(await visible(), expected, message + ': ' + toggles.join(' '));
    }
    await evaluate(`$('#table-search').trigger('focus').val('effect:stun skill:ex').trigger('input')`);
    assert.deepEqual(await visible(), ['header', 'stunex'], 'Typed skill filters');
    assert.equal(await evaluate(`$('[data-toggle="effect-stun"]').hasClass('active') && $('[data-toggle="skill-ex"]').hasClass('active')`), true);
    assert.equal(await evaluate(`$('.controls-advanced').hasClass('mw-collapsed')`), true, 'Typing leaves the advanced filters as they are');
    await load('#effect-healing_skill-ex');
    assert.deepEqual(await visible(), ['header', 'healer'], 'Skill filter URLs must restore the selection');
    assert.equal(await evaluate(`$('.controls-advanced').hasClass('mw-collapsed')`), false, 'Skill filter URLs open the advanced filters');
    assert.equal(await evaluate(`$('[data-toggle="effect-healing"]').attr('aria-pressed')`), 'true', 'Restored toggles are pressed');
    await load('#school-trinity');
    assert.equal(await evaluate(`$('.controls-advanced').hasClass('mw-collapsed')`), true, 'Other filter URLs leave the advanced filters closed');
    console.log('PASS: skill filters: effects, skill types and damage targets on one skill, any value within a selection, rows without skill data, header rows, typed filters, URLs and the advanced filters toggle.');
}
