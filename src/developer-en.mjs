import translations from './developer-en.json' with { type: 'json' };

const names = {
  "start": "Plugin setup",
  "architecture": "Design a plugin around a user task",
  "delivery": "Build and deliver independently",
  "native-ui": "Native UI workshop",
  "services": "From saved settings to a verified result",
  "acceptance": "Compatibility, testing and handoff",
  "api": "SDK reference",
  "catalog": "UI slot rules",
  "verify": "Allowlists and admission",
  "vm-example": "VM tab example",
  "tasks-example": "Backend task example",
  "slots-example": "Shared slot testing",
  "backend": "Shared Rust library",
  "tower": "Tower client",
  "protocols": "Service protocols",
  "vm-update": "Online managed VM updates",
  "pack": "Rust packager",
  "compat": "npm packaging",
  "migration": "Migration and verification",
  "project": "Repository and PRs",
  "agent": "AI development template"
};
const labels = {
  全局:'Global',全局顶栏操作:'Global top bar actions',应用菜单:'Application menu',容器:'Containers',
  数据保护:'Data protection',监控:'Monitoring',网络与安全:'Network & security',运维工具:'Operations tools',
  插件拓展:'Plugin extensions',资源中心:'Resource center',设置:'Settings',存储:'Storage',模块导航:'Module navigation',
  左侧导航:'Sidebar',备份与容灾:'Backup & disaster recovery',内容库:'Content library',事件:'Events',文件存储:'File storage',
  容器镜像仓库:'Container image registry','Kubernetes 服务':'Kubernetes service',回收站:'Recycle bin',报表:'Reports',
  资源规划:'Resource planning',系统配置:'System configuration',资源树:'Resource tree',节点操作:'Node actions',
  节点右键菜单:'Node context menu',扩展入口:'Extension entry',抽屉页签:'Drawer tab',抽屉更多操作:'Drawer more actions',
  批量操作:'Bulk actions',右键菜单:'Context menu',详情页签:'Detail tab',概览卡片:'Overview card',
  详情更多操作:'Detail more actions',网络拓扑工具栏:'Network topology toolbar',
};
function translate(source) {
  if (!/\p{Script=Han}/u.test(source)) return source;
  const result = translations[source] ?? labels[source];
  if (!result) throw Error('Missing English guide translation for '+source);
  return result;
}

// Only translate explanatory comments and monolingual strings in executable
// examples. Preserve bilingual dictionaries, test data and protocol values.
const literals = {
  项目目录:'projectDir', 许可证路径:'licensePath', 插件ID:'pluginId', 双语标签:'bilingualLabel',
  " 或 ":' or ', 't(中文, 英文?)':'t(chinese, english?)', '调用人 ID':'callerId',
  组名:'group', '插件 ID':'plugin-id', '&lt;插件&gt;':'&lt;plugin&gt;', 操作:'operation', 前缀:'prefix',
  目标:'target', 源码摘要:'source-digest', 'ZIP 路径':'ZIP-path',
  '在 setup 返回的对象中使用这个激活函数':'Use this activation function in the object returned by setup',
  '在这里根据 store.get() 同步本次激活需要的功能':'Synchronize features for this activation using store.get()',
  '同时停止本次激活拥有的计时器、监听器和连接':'Also stop timers, listeners and connections owned by this activation',
  '工厂返回该实例，卸载时由框架调用 dispose()':'The factory returns this instance. The framework calls dispose() on unload',
  '用作 defineAction 的 run 回调，openPreview 是插件自己的预览函数。':'Use as the run callback of defineAction. The plugin supplies openPreview.',
  'operationId 已在点击时创建并保留。只允许首次提交进入 submit 分支。':'The click handler created and retained operationId. Only the first submission may enter the submit branch.',
  显示名称:'Display name',容量提醒:'Capacity alert',通知范围:'Notification scope',
  '仅显示当前用户可见的资源。':'Only resources visible to the current user are shown.',
};
function localizeCode(code) {
  for (const [key,value] of Object.entries(literals)) code=code.replaceAll(key,value);
  return code;
}
function example(block) {
  if (!/language-(text|markdown)/u.test(block)) return localizeCode(block);
  return block.replace(/^(<pre><code[^>]*>)([\s\S]*)(<\/code><\/pre>)$/u, (_,open,body,close)=>
    open+body.split('\n').map(line=>line.replace(line.trim(),()=>translate(line.trim()))).join('\n')+close);
}

// The importer emits a fixed set of block tags. Use their boundaries to look
// up whole sentences. Each @ stands for one unchanged tag, code span or @.
// Both editions retain the same anchors, links, tables and diagram references.
const boundaries=/(<pre>[\s\S]*?<\/pre>|<\/?(?:p|h[1-3]|td|th|li|tr|ul|ol|blockquote|table|thead|tbody|div)\b[^>]*>|\n)/gu;
function englishHTML(html) {
  return html.split(boundaries).map((part,index)=>{
    if (part.startsWith('<pre>')) return example(part);
    if (index%2) return part.replace(/data-label="([^"]*)"/gu,(_,value)=>'data-label="'+translate(value)+'"');
    const tokens=[];
    const key=part.trim().replace(/<code>[^<]*<\/code>|<svg[\s\S]*?<\/svg>|<[^>]+>|@/gu,token=>{
      tokens.push(token.startsWith('<code>')?localizeCode(token):token);
      return '@';
    });
    const text=translate(key);
    if (text.split('@').length!==tokens.length+1) throw Error('Mismatched guide placeholders for '+key);
    const output=text.replace(/&(?!\w+;|#\d+;)/gu,'&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
      .replace(/[、，]/gu,', ').replaceAll('。','.').replaceAll('@',()=>tokens.shift());
    return part.replace(part.trim(),()=>output);
  }).join('');
}
export function englishEdition(book) {
  const pages=Object.fromEntries(Object.entries(book.pages).map(([key,body])=>[key,englishHTML(body)]));
  const slots=Object.fromEntries(book.slots.map(slot=>[slot.id,{
    group:translate(slot.group),
    label:slot.label.split(' · ').map(translate).join(' · '),
    fields:slot.fields.map(([name,body])=>[translate(name),englishHTML(body)]),
    caption:slot.caption && translate(slot.caption),
    exampleCaption:slot.exampleCaption && translate(slot.exampleCaption),
  }]));
  return {names,pages,slots};
}
