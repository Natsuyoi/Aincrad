param([string]$Mode)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
if($Mode -eq 'speak'){
 $s=New-Object System.Speech.Synthesis.SpeechSynthesizer
 $stream=New-Object IO.MemoryStream
 try{
  $s.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::NotSet,[System.Speech.Synthesis.VoiceAge]::NotSet,0,[Globalization.CultureInfo]::GetCultureInfo('zh-CN'))
  $s.SetOutputToWaveStream($stream)
  $s.Speak([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::ReadLine())))
  $s.SetOutputToNull()
  [Console]::WriteLine([Convert]::ToBase64String($stream.ToArray()))
 }finally{$s.Dispose();$stream.Dispose()}
}elseif($Mode -in 'listen','fixture','pcm'){
 $r=New-Object System.Speech.Recognition.SpeechRecognitionEngine([Globalization.CultureInfo]::GetCultureInfo('zh-CN'))
 try{
  $r.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
  if($Mode -eq 'pcm'){
   $pcm=[IO.MemoryStream]::new([Convert]::FromBase64String([Console]::ReadLine()))
   $format=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
   $r.SetInputToAudioStream($pcm,$format)
  }elseif($Mode -eq 'fixture'){$r.SetInputToWaveFile($env:AINCRAD_SAMPLE_WAV)}else{$r.SetInputToDefaultAudioDevice()}
  $item=$r.Recognize([TimeSpan]::FromSeconds(7))
  if($item -and $item.Text){[Console]::WriteLine([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($item.Text)))}
 }finally{$r.Dispose()}
}else{throw 'Unknown mode'}
