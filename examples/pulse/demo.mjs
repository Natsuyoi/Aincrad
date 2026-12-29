import { batches } from './schedule.mjs';
const tasks = [
  {id:'deploy', deps:['test','lint']},
  {id:'test', deps:['build']},
  {id:'build', deps:[]},
  {id:'lint', deps:['build']}
];
console.log(batches(tasks).map(batch=>batch.join(' + ')).join(' -> '));
