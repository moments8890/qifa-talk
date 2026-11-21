import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildPublicSourceInventory,
  classifyEvent,
  normalizeEvents,
  parseEventBlock,
  parseHeading,
} from '../../scripts/notion-sync/parse.mjs';

test('builds failure diagnostics from public event fields only', () => {
  const inventory = buildPublicSourceInventory(
    [{ heading: '059. Public title' }],
    [{
      number: 58,
      title: 'Public title',
      date: '10/23/2026',
      sourceBlockId: 'block-58',
      host: 'private contact',
      description: 'not needed for diagnostics',
      links: [{ href: 'https://private.example' }],
    }],
  );

  assert.deepEqual(inventory, [{
    heading: '059. Public title',
    resolvedNumber: 58,
    title: 'Public title',
    date: '10/23/2026',
    sourceBlockId: 'block-58',
  }]);
});

test('parses a numbered heading and metadata', () => {
  const event = parseEventBlock({
    heading: '054. 边走边认识西雅图｜Ballard',
    text: [
      '054. 边走边认识西雅图｜Ballard',
      '时间：10/4/2026 周日',
      '地点：Ballard',
      '类型：沉浸式体验',
      'Host：Lay & 老魏',
      '💡',
      '边走边聊 Ballard 的历史和移民文化。',
    ].join('\n'),
    links: [],
    images: [{ src: 'https://zhz1208.notion.site/image/054.jpg', alt: '' }],
    blockId: 'block-054',
  });

  assert.equal(event.number, 54);
  assert.equal(event.title, '边走边认识西雅图｜Ballard');
  assert.equal(event.date, '10/4/2026');
  assert.equal(event.dateDisplay, '10/4/2026 周日');
  assert.equal(event.location, 'Ballard');
  assert.equal(event.type, '沉浸式体验');
  assert.equal(event.host, 'Lay & 老魏');
  assert.equal(event.description, '边走边聊 Ballard 的历史和移民文化。');
  assert.equal(event.posterUrl, 'https://zhz1208.notion.site/image/054.jpg');
});

test('rejects ambiguous multiple poster candidates for one event', () => {
  assert.throws(
    () => parseEventBlock({
      heading: '054. Poster ambiguity',
      text: '054. Poster ambiguity\n时间：10/4/2026 周日',
      links: [],
      images: [
        { src: 'https://zhz1208.notion.site/image/a.jpg', alt: '' },
        { src: 'https://zhz1208.notion.site/image/b.jpg', alt: '' },
      ],
      blockId: 'block-054',
    }),
    /event 054 has ambiguous poster candidates/u,
  );
});

test('ignores unnumbered candidates', () => {
  assert.equal(parseHeading('0XX. 在水下呼吸'), null);
});

test('ignores an explicitly superseded Notion source block', () => {
  const raw = {
    blockId: 'stale-block',
    heading: '073. Life Coach 大揭秘',
    text: '073. Life Coach 大揭秘\n时间：1/9/2027\n地点：Bellevue Library',
    links: [],
    images: [],
  };
  const overrides = {
    sourceBlocks: {
      'stale-block': { ignore: true, reason: 'Superseded duplicate' },
    },
  };

  assert.equal(parseEventBlock(raw, overrides), null);
});

test('applies the October 14 source numbering without collisions or gaps', () => {
  const overrides = JSON.parse(readFileSync(
    new URL('../../scripts/notion-sync/overrides.json', import.meta.url),
    'utf8',
  ));

  const currentHeadings = [
    '057. 从相对论的角度聊聊时间的真相',
    '058. 聊聊《红楼梦》里的人和诗',
    '059. 我的中美甲状腺癌治疗经历',
    '060. [返场] 第二次世界大战到底发生了什么',
    '061. 未知探索局 Unknown Club',
    '062. 来聊聊食物浪费',
    '063. 新手爸妈预告',
    '064. 科学与基督边界之小议',
    '065. 欢迎各位大法官：模拟美国宪法法庭',
    '066. 美国文学赏析——从浪漫主义到现实主义',
    '067. 待定',
    '066.  Life Coach 大揭秘',
    '067. 从被规划到自我规划：从Chinatown的变化看尽美国城市规划中少数族裔权力的不公和演变',
    '066. 游戏人间',
  ];
  assert.deepEqual(
    currentHeadings.map((heading) => parseHeading(heading, overrides).number),
    Array.from({ length: 14 }, (_, index) => index + 57),
  );

  assert.deepEqual(
    parseHeading('062. 来聊聊食物浪费', overrides),
    { number: 62, title: '来聊聊食物浪费' },
  );
  assert.deepEqual(
    parseHeading('067. 待定', overrides),
    { number: 67, title: '待定' },
  );
  assert.deepEqual(
    parseHeading('067. 从被规划到自我规划：从Chinatown的变化看尽美国城市规划中少数族裔权力的不公和演变', overrides),
    {
      number: 69,
      title: '从被规划到自我规划：从Chinatown的变化看尽美国城市规划中少数族裔权力的不公和演变',
    },
  );
  assert.deepEqual(
    parseHeading('066. 游戏人间', overrides),
    { number: 70, title: '游戏人间' },
  );

  const events = [
    ...Array.from({ length: 56 }, (_, index) => ({
      number: index + 1,
      title: `Historical event ${index + 1}`,
      date: '10/11/2026',
    })),
    ...currentHeadings.map((heading) => ({
      ...parseHeading(heading, overrides),
      date: '10/18/2026',
    })),
  ];
  const normalized = normalizeEvents(events, {
    asOf: '2026-10-14', minimumCount: 60,
  });
  assert.equal(normalized.length, 70);
  assert.equal(normalized.filter((event) => event.status === 'past').length, 56);
  assert.equal(normalized.filter((event) => event.status === 'upcoming').length, 14);
});

test('classifies dates against an injected Pacific date', () => {
  assert.equal(classifyEvent('10/2/2026', '2026-10-03'), 'past');
  assert.equal(classifyEvent('10/4/2026', '2026-10-03'), 'upcoming');
});

test('rejects impossible calendar dates', () => {
  assert.throws(
    () => parseEventBlock({
      heading: '054. Invalid date',
      text: '054. Invalid date\n时间：2/29/2026 周日',
      links: [],
      blockId: 'bad-date',
    }),
    /invalid date.*2\/29\/2026/u,
  );
});

test('omits optional placeholders and derives a factual fallback title', () => {
  const event = parseEventBlock({
    heading: '065. 待定',
    text: [
      '065. 待定',
      '时间：11/29/2026 周日',
      '地点：Bellevue Library',
      '类型：科普/讨论',
      'Host：待定',
      '待定',
    ].join('\n'),
    links: [],
    blockId: 'event-065',
  });

  assert.equal(event.title, '科普/讨论活动');
  assert.equal(event.host, '');
  assert.equal(event.description, '');
});

test('rejects duplicate final event numbers', () => {
  assert.throws(
    () => normalizeEvents([
      { number: 54, title: 'A', date: '10/4/2026' },
      { number: 54, title: 'B', date: '10/11/2026' },
    ], { asOf: '2026-10-03', minimumCount: 2 }),
    /duplicate event number 054/,
  );
});

test('collapses identical render clones of the same Notion block', () => {
  const event = {
    number: 1,
    title: 'A',
    date: '10/4/2026',
    sourceBlockId: 'notion-block-1',
    links: [],
  };

  assert.deepEqual(
    normalizeEvents([event, { ...event }], {
      asOf: '2026-10-03',
      minimumCount: 1,
    }),
    [{ ...event, status: 'upcoming' }],
  );
});

test('rejects conflicting clones even when their Notion block ID matches', () => {
  assert.throws(
    () => normalizeEvents([
      {
        number: 1,
        title: 'A',
        date: '10/4/2026',
        sourceBlockId: 'notion-block-1',
      },
      {
        number: 1,
        title: 'Changed',
        date: '10/4/2026',
        sourceBlockId: 'notion-block-1',
      },
    ], { asOf: '2026-10-03', minimumCount: 1 }),
    /duplicate event number 001.*notion-block-1.*"title":"A".*"title":"Changed"/u,
  );
});

test('fails closed when extraction returns too few numbered events', () => {
  assert.throws(
    () => normalizeEvents([
      { number: 54, title: 'A', date: '10/4/2026' },
    ], { asOf: '2026-10-03', minimumCount: 60 }),
    /extracted 1 numbered events; expected at least 60/,
  );
});

test('allows reserved gaps in future Notion event numbers', () => {
  const events = normalizeEvents([
    ...Array.from({ length: 69 }, (_, index) => ({
      number: index + 1, title: `Event ${index + 1}`, date: '11/1/2026',
    })),
    { number: 71, title: 'Life as a Game', date: '12/26/2026' },
    { number: 73, title: 'Life Coaching', date: '1/9/2027' },
  ], { asOf: '2026-11-03', minimumCount: 69 });
  assert.equal(events.length, 71);
  assert.equal(events.find((event) => event.number === 62).status, 'past');
  assert.deepEqual(events.slice(-2).map((event) => event.number), [71, 73]);
  assert.ok(events.slice(-2).every((event) => event.status === 'upcoming'));
});
