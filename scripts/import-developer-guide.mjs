// Import a reviewed, pinned edition without executing the offline reader.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const source = await readFile(process.argv[2]);
assert.equal(createHash('sha256').update(source).digest('hex'),
  'b1b5bf9e9f8dfc143fe461f40a61dbd8c7a71320f5bd6ec8f2484aa02eeebd55',
  'Review the new chapters, examples and anonymized diagrams before updating the pinned edition.');
const text = source.toString('utf8');
const start = text.indexOf('const book=') + 'const book='.length;
const book = JSON.parse(text.slice(start, text.indexOf(';\n', start)));
const chapters = ['start','project','agent','api','catalog','verify','vm-example','tasks-example',
  'slots-example','backend','tower','protocols','vm-update','pack','compat','migration'];
const { version, slots } = book;
const pages = {}, names = {}, figures = {};
for (const key of chapters) {
  names[key] = book.names[key];
  // Keep references to SDK files as labels. Source attachments stay offline.
  pages[key] = book.pages[key].replace(/<a href="#file-[^"]+">([\s\S]*?)<\/a>/gu, '$1');
}
// The offline access chapter still counts the six retired navigation IDs.
pages.verify = pages.verify.replace('计入 105 个标准位置', '计入 99 个标准位置')
  .replace('注册表中有 104 个公开位置，本手册列出其中 98 个。','注册表中有 98 个公开位置。');
// rc.23 includes historical rc.51 comparisons. In the rc.60 adapter the
// sidebar group and selection bar already exist. Keep the original drawings
// as illustrations, distinct from observations on a live installation.
pages.start = pages.start.replace('原生布局为脱敏示意，建议布局仅供讨论。','原生布局已脱敏。挂载示意用于说明位置，历史布局仅供对照。')
  .replace('批量动作和带左栏的 SKS 概览仍待真实样本。','实际入口取决于版本、页面状态与权限。');
for (const slot of slots) {
  if (slot.id==='resource.physical-disk.list.toolbar') {
    slot.fields[2][1]=slot.fields[2][1].replace('建议布局','挂载示意');
  }
  const sidebar=slot.id.startsWith('module.');
  const bulk=slot.id.endsWith('.list.bulk-actions');
  if (sidebar || bulk) {
    const {current,native,intro,proposal}=slot.modes;
    slot.modes={native, intro, example:proposal, legacy:current};
    for(const mode of Object.keys(slot.modes)) if(!slot.modes[mode]) delete slot.modes[mode];
    slot.exampleCaption=(slot.proposalText||slot.bulkHint||'').replace('建议布局，尚未实现。','');
    delete slot.caption;
    delete slot.proposalText;
    delete slot.bulkHint;
    if (sidebar) {
      if (slot.id==='module.network-security.navigation') {
        slot.label='网络与安全 · 左侧导航';
        slot.fields[2][1]='<p>框架支持 <code>#/everoute/service</code> 和 <code>#/network-and-security/service</code>。服务和设置须属于不同分组，服务组在设置组之前。</p>';
      }
      slot.fields[3][1]='<p>'+slot.exampleCaption+'同一模块的入口共用一个分组。打开页面时保留左栏，在右侧显示插件内容。动作在当前界面执行。</p>';
    } else {
      slot.fields[2][1]=slot.fields[2][1].replace('列表的工具栏','列表的已选栏').replace('框架现状与建议布局','挂载示意与历史布局');
      slot.fields[3][1]='<p>勾选后，插件操作位于已选栏右侧操作组的最前面，清空选择后隐藏。提交前调用 <code>assertCurrent()</code> 并核对 <code>context.selection.ids</code>。</p>';
      slot.fields[4][1]='<p>无法匹配原生已选栏时隐藏入口。无法核实选择范围、数量超限或集群不符合要求时禁用操作。</p>';
    }
  }
  for (const id of Object.values(slot.modes)) {
    assert.match(id, /^[a-z0-9.-]+$/u);
    const image = book.images[id];
    assert.match(image, /^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]+$/u);
    figures[id] = { box: book.boxes[id], webp: image.split(',')[1] };
  }
}
const content = JSON.stringify({ version, names, pages, slots }, null, 2);
assert.doesNotMatch(content, /file:\/\/|#file-|https:\/\/|<script|<iframe|<img|[a-z]:\\\\|(?:10|192\.168)\.\d+\.\d+\.\d+|Bearer\s+\S+/iu);
assert.equal(slots.length, 99);
assert.equal(Object.keys(figures).length, 174);
await writeFile(new URL('../src/developer-guide.json',import.meta.url),content+'\n');
await writeFile(new URL('../src/developer-figures.json',import.meta.url),JSON.stringify(figures,null,2)+'\n');
