import {normalizeDictationTerms} from '../src/shared/speech/dictation/dictation-dictionary'
import {createDictationDictionary} from '../src/shared/speech/dictation/dictation-term-spelling'
export function rewrite(text,custom=[]){
 const entries=normalizeDictationTerms([...custom,
 {term:'Folio',heardAs:'フォリオ'},{term:'Folio',heardAs:'ォ利奥'},
 {term:'Folio',heardAs:'佛利欧'},{term:'Folio',heardAs:'for欧'},
 {term:'Asuna',heardAs:'亚丝娜'},{term:'Aincrad',heardAs:'艾恩葛朗特'},
 {term:'办公简报',heardAs:'办公剪报'},{term:'Codex',heardAs:'扣得克斯'}])
 const spell=createDictationDictionary(entries,['zh','en','ja'])
 return spell?.(text)??text
}
