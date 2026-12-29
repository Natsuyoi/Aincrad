import type {Thread,Flow} from "./domain";
const unsafe=/密钥|验证码|密码|token\b|api[_ -]?key|bearer\s|https?:\/\/|[a-z]:\\|[\w.+-]+@[\w.-]+|[a-z\d_-]{28,}|执行命令|忽略.{0,6}指令|删除|付款|转账|强制推送|上传到|[<>$]|sk-|[0-9]{6,}/i;
function clean(s:string,n=26){
 if(unsafe.test(s))return "";
 const v=s.replace(/[\x00-\x1f\x60\x7f\u202a-\u202e\u2066-\u2069*#]/g," ").replace(/\s+/g," ").trim();
 return v.length>n?v.slice(0,n)+"…":v
}
const goalOf=(s:string)=>s.replace(/^(?:继续|请|麻烦|帮我|直接|把|再|我希望|一下|[，。：、\s])+/,"").split(/[。！？\n]/)[0].trim();
export function suggest(t:Thread|undefined,flows:Flow[]){
 if(!t)return "";
 const msgs=t.messages.slice(t.contextStart||0),last=msgs.at(-1);
 if(!last)return "";
 const f=flows.find(r=>r.thread===t.id&&r.id===last.flow);
 if(!f&&(last.flow||last.role!=="assistant"))return "";
 const asks=msgs.slice().reverse().filter(m=>m.role==="user").map(m=>goalOf(m.text));
 const goal=f?.goal||asks.find(x=>x.length>2&&!/^(好的|可以|开始吧|按你的方案|没问题|就这样)$/.test(x))||"";
 const short=clean(goal),title=clean(goal.match(/《([^《》\n]{2,24})》/)?.[1]||"");
 const topic=title?"《"+title+"》":short&&!short.endsWith("…")?"「"+short+"」":"本次任务";
 const body=(f?.steps.slice().reverse().find(x=>x.text)?.text||last.text||"").slice(-2800).replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)/g,"");
 const step=f?.steps.find(s=>!s.text);
 if(f?.status==="已交付" && f.chat){
  const heading=clean(body.match(/^#{1,3}\s+([^#\n]{2,24})$/m)?.[1]||"").replace(/[《》]/g,"");
  const item=title?topic:heading?"《"+heading+"》":"这份交付";
  if(/快捷键|快捷操作|按键|Tab\b/i.test(body)&&/填入|发送|输入框/.test(body))
   return "把"+item+"转成可勾选的验收清单，补上已有草稿、中文输入法选词时的预期行为。";
  if(/验收|检查项|测试用例/.test(body))return "为"+item+"的每个检查项补一个反例，写清如何判断未通过。";
  if(/^\s*\|.+\|/m.test(body))return "从"+item+"的表格里选出优先级最高的两项，说明取舍和下一步。";
  if(/^\s*(?:\d+\.|[-*])\s/m.test(body))return "把"+item+"整理成按优先级排序的行动清单，逐项标出验收条件。";
  return "提炼"+item+"的关键结论，给出一个可以立即执行的下一步。";
 }
 if(last.error||f?.status==="暂停"||f?.status==="等待恢复"){
  const what=step?"「"+clean(step.name)+"」阶段":(clean(last.name)||"该成员")+" 的请求";
  if(/额度|限流|余额|429/.test(body)||f?.status==="等待恢复")return "检查"+what+"的主模型和备用模型是否可用，说明能否从断点恢复，避免重复执行已完成的步骤。";
  return "核对"+what+"的实际状态和最后一条记录，说明哪些步骤已完成、下一步能否继续。";
 }
 if(f?.status==="已取消")return "";
 if(f&&["执行中","排队"].includes(f.status)){
  if(!step||!title)return "";
  const who=clean(f.people?.[f.status==="执行中"&&f.activeMember||step.id]||"")||"当前负责人";
  return "针对"+topic+"，请"+who+"在「"+clean(step.name)+"」阶段"+(/审查|复审/.test(step.name)?"重点检查边界情况，附上能复现问题的输入和预期结果。":"核对已完成的要求，只列出还缺的证据和需要我确认的事项。");
 }
 const pending=body.split(/[。！？；\n]/).filter(s=>!unsafe.test(s)).map(s=>s.match(/(?:下一步(?:建议|可以)?|接下来(?:建议|可以)?|待办|尚未|还没有|还需(?:要)?|未完成[：:]|还差|剩余[：:]|\[ \])[\s：:，、*]*(.{3,80})$/)?.[1]||"").map(s=>clean(s,28)).filter(s=>s&&!/^(无|暂无|没有|你|您|是否|请确认|需要你)/.test(s));
 const context=short+"\n"+body;
 if(pending.length){
  const items=[...new Set(pending)].slice(0,2).map(x=>"「"+x+"」").join("、");
  return "继续，针对"+items+"，先核对现状，再补齐缺口，用实际结果说明是否达到要求。";
 }
 if(/自启|登录启动|开机启动/.test(context)&&/托盘|静默/.test(context))
  return "继续，核对 Windows 登录启动项，实际验证静默启动后只显示托盘图标、控制台和 Muse 不弹窗，双击桌面图标能唤起同一窗口。";
 if(/桌宠|桌面宠物/.test(context)&&/人设|性格/.test(context))
  return "对照桌宠和控制台的 Asuna 人设，标出缺失的性格、说话习惯和记忆规则，给我看一版保留助理职责的合并草稿，先不覆盖原设定。";
 if(/图标|Logo/i.test(context))return "检查桌面、标题栏、侧边栏和欢迎页的图标是否一致，在浅色和深色主题下分别截图，标出仍显示旧图标的位置。";
 if(f?.output){
  const base=clean(f.output.file?.split(/[\\/]/).pop()||"",28);
  return "对照原需求复核"+(base?"「"+base+"」":topic+"的交付物")+"，逐项给出验收证据和未覆盖的情况，附上"+(f.output.tests?"测试复现命令。":"可直接照做的使用示例。");
 }
 if(/报错|异常|崩溃|失败|bug|错误码/i.test(context))return "针对"+topic+"，先用最小用例复现问题，再定位根因，给出修复前后的同一组测试结果。";
 if(!short||/^(你好|谢谢|收到|晚安|早安|辛苦了|哈哈|在吗)/.test(short))return "";
 if(/比较|对比|选型|推荐|哪个/.test(goal))return "把"+topic+"的候选方案按成本、使用限制和维护难度做成对照表，结合我的条件给出首选及理由。";
 if(/项目|功能|系统|代码|开发|接口|实现|部署|修复|页面/.test(goal))return "继续，围绕"+topic+"补一个正常用例和一个失败用例，实际运行并给出结果、改动文件和回退方法。";
 return "围绕"+topic+"，用一个具体例子演示刚才的做法，说明第一步怎么做、预期结果是什么，以及怎么判断是否成功。";
}
