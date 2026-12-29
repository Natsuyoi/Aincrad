import {lexer, type Token} from "marked";
import {Fragment, memo, type ReactNode} from "react";

function render(ts:Token[]):ReactNode {
 return ts.map((t,i)=>{
  const body=():ReactNode=>"tokens" in t && t.tokens?render(t.tokens):"text" in t?t.text:t.raw;
  switch(t.type){
   case "space":return null;
   case "hr":return <hr key={i}/>;
   case "br":return <br key={i}/>;
   case "heading":return t.depth===1?<h3 key={i}>{body()}</h3>:<h4 key={i}>{body()}</h4>;
   case "strong":return <strong key={i}>{body()}</strong>;
   case "em":return <em key={i}>{body()}</em>;
   case "del":return <del key={i}>{body()}</del>;
   case "paragraph":return <p key={i}>{body()}</p>;
   case "blockquote":return <blockquote key={i}>{body()}</blockquote>;
   case "code":return <pre key={i}><code>{t.text}</code></pre>;
   case "codespan":return <code key={i}>{t.text}</code>;
   case "list":{
    const Tag=t.ordered?"ol":"ul";
    return <Tag key={i} start={t.start||undefined}>{t.items.map((x:any,j:number)=><li key={j}>{x.task&&<input disabled type="checkbox" checked={x.checked}/>}{render(x.tokens)}</li>)}</Tag>
   }
   case "table":{
    const row=(cells:{tokens:Token[]}[],Tag:"th"|"td")=>cells.map((c,j)=><Tag key={j}>{render(c.tokens)}</Tag>);
    return <div key={i} className="gridScroll"><table><thead><tr>{row(t.header,"th")}</tr></thead><tbody>{t.rows.map((r:any,j:number)=><tr key={j}>{row(r,"td")}</tr>)}</tbody></table></div>
   }
   case "text":case "escape":case "link":return <Fragment key={i}>{body()}{t.type==="link"&&t.href!==t.text&&/^https?:\/\//i.test(t.href)?" ("+t.href+")":null}</Fragment>;
   default:return <Fragment key={i}>{t.raw}</Fragment>
  }
 })
}
export const Rich=memo(function Rich({text="",name}:{text?:string,name?:string}){
 const clean=name&&text.trimStart().split(/\r?\n/)[0].trim()==="**"+name+"**"&&text.trim().includes("\n")?text.trimStart().replace(/^.*\n/,""):text;
 try{return <div className="rich">{render(lexer(clean,{gfm:true,breaks:true}))}</div>}catch{return <div style={{whiteSpace:"pre-wrap"}}>{text}</div>}
})

