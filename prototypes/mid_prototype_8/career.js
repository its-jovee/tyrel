// The replay establishes a question. Only a player's explicit answer and
// their choice of what to check can give Thomas a useful criterion.
const checks={
 focus:['Time to focus','I want uninterrupted time to think before a review.','Looking back at last week, how much uninterrupted time did you have, and what broke it up?'],
 ownership:['Decision ownership','I want to make decisions in my area without waiting for approval at every step.','What could I decide on my own in the first month, and what needs a review?'],
 flexibility:['Different ways to contribute','I want people to be able to contribute in writing as well as in meetings.','Can you give me an example of someone changing a decision through written feedback?'],
 facilitation:['Shaping how we work','I want to help shape how the team works together.','When someone last suggested changing how the team works, what happened?'],
 company:['Working alongside others','I want regular chances to solve problems with a teammate.','When did two people here last work through a tricky problem together?'],
 support:['Access to help','I want to know who can help when I get stuck.','When a new teammate got stuck recently, how did they get unstuck?'],
 scope:['Choosing what to cut','I want a say in what gets cut when time is tight.','When a deadline got tight recently, who decided what to leave out?'],
 craft:['Time to improve the work','I want time to go back and improve something after it ships.','What did the team go back and improve after the last launch?'],
 recovery:['Planning for setbacks','I want the team to make room for recovery after a setback.','What changed in the plan after the last unexpected setback?'],
 feedback:['Contact with users','I want to hear directly from the people using what I build.','When did someone doing this job last talk directly to a user, and what changed?'],
 boundaries:['Clear handoffs','I want to know where my responsibility ends and a teammate’s begins.','Can you walk me through a recent handoff between two people in this role?']
};
const topic=key=>({key,label:checks[key][0],criterion:checks[key][1],question:checks[key][2]});
const route=(reflection,bridge,keys,example)=>({reflection,bridge,options:keys.map(topic),example});
const beachOnly=reflection=>({reflection,bridge:'',options:[],beachOnly:true});
const decisions={
 'The countdown':route('You were watching the time each had left.',
  'When two people need something urgently, how do you work out who can wait?',
  ['scope','support'],'I check what will break if either of them has to wait.'),
 'I thought I could get both':route('You were trying to make both rescues work.',
  'Tell me about a time you tried to fit two urgent things in. What gave you a sense of what was possible?',
  ['scope','recovery'],'I split the work with a teammate and we checked back halfway through.'),
 'I only saw one':beachOnly('Then it wasn’t a choice between them for you. Thanks for telling me.'),
 'It was closer':beachOnly('That one was easier to reach. That makes sense.'),
 'I missed the request':beachOnly('You didn’t see Coral ask. Thanks for flagging that.'),
 'I just tapped':beachOnly('You were just tapping. We can leave it there.'),
 'I just grabbed it':beachOnly('It happened in the moment. We can leave it there.'),
 'I lost track':beachOnly('You weren’t keeping a tally.'),
 'I was curious':beachOnly('You wanted to see what would happen.'),
 'I had a favourite':beachOnly('You had a soft spot for that one.'),
 'I wanted it to get a turn':route('You wanted to give that one a turn.',
  'When a few teammates all need your time, how do you make room for someone who has been waiting?',
  ['facilitation','support'],'I keep part of my afternoon free for people who haven’t had a turn.'),
 'Keep the bank intact':route('You wanted the bank to hold.',
  'When did protecting something that worked get in the way of something else your team needed?',
  ['scope','recovery'],'We kept our release process stable even though it meant a slower launch.'),
 'Dig a doorway':route('You were thinking about opening a route.',
  'Have you found a way to give someone access to what they needed without undoing a safeguard?',
  ['ownership','facilitation'],'We made a test environment so people could experiment safely.'),
 'I hadn’t seen the berry':beachOnly('The berry wasn’t part of your decision.'),
 'The view':route('You wanted Coral to have that view.',
  'Has someone asked you for something that came with a risk? How did you handle it?',
  ['feedback','ownership'],'A customer wanted an early build, so we agreed on what could still change.'),
 'Keeping Coral dry':route('You were watching the water.',
  'When someone asks for something risky at work, how do you talk through the downside with them?',
  ['feedback','boundaries'],'I show them the tradeoff and we decide together.'),
 'I was testing the water':beachOnly('You were trying to see how far the wave could go.'),
 'Open it later':route('You had a different plan for after the wave.',
  'When did you ask someone to wait for a change they wanted? What helped you decide when to revisit it?',
  ['feedback','scope'],'We kept the old sign-in process until the busy week had passed.'),
 'Keep the shelter':route('You wanted to keep that shelter in place.',
  'When did a request conflict with a safeguard you wanted to keep? How did you handle it?',
  ['feedback','ownership'],'I explained what the rule protected and we tried a smaller change.'),
 'I missed Teal asking':beachOnly('You didn’t see the request. I’ll leave that part out.'),
 'Teal wanted out':route('That request mattered to you.',
  'When did someone ask for a change to something you had just built? What did you do?',
  ['feedback','craft'],'We opened a trial version for a few customers and watched where they got stuck.'),
 'I had time to rebuild':route('You saw time to put the wall back.',
  'How do you tell when a change is easy enough to undo that it’s worth trying?',
  ['recovery','ownership'],'We tried a smaller version for a week before deciding.')
};
const paths={
 decision:decisions,
 flood:{
  'I thought it would drain':route('You expected the water to find a way out.',
   'When something you build behaves differently than you expected, what helps you figure out why?',
   ['craft','support'],'I try to reproduce it and invite a second pair of eyes.'),
  'I didn’t see the water':beachOnly('You couldn’t see what was happening inside the room.'),
  'I was experimenting':beachOnly('You were seeing how the water worked.'),
  'I wanted a way out for everyone':route('You wanted a route anyone could use.',
   'When did you last change how something worked so the next person could get through on their own?',
   ['facilitation','ownership'],'I wrote up the steps and gave the team access to the test account.'),
  'I wanted to keep the wall':route('You wanted the wall to stay up.',
   'When have you fixed an urgent problem while keeping the rest of a system running?',
   ['recovery','craft'],'We isolated the broken part and kept the rest open.'),
  'It seemed fastest':route('Time was tight.',
   'When something goes wrong at work, what gets a quick fix and what has to wait?',
   ['scope','recovery'],'We called back affected customers and investigated the root cause later.'),
  'I just reacted':beachOnly('You acted in the moment. We can leave it there.')
 },
 food:{
  ...decisions,
  'Do it without me':route('You wanted Yellow to finish the trip independently.',
   'When did you last remove an obstacle so a teammate could finish something without you?',
   ['ownership','facilitation'],'I made a checklist so the next person could publish without waiting for me.'),
  'Keep the food safe':route('You had the food in mind.',
   'When did you last change how your team did something to protect the result?',
   ['recovery','craft'],'We made a backup before changing the booking system.'),
  'It was quicker':route('Time mattered in that moment.',
   'At work, when is doing something yourself worth the time it saves?',
   ['scope','boundaries'],'I handled a customer issue while my colleague finished a demo.'),
  'I wanted to help directly':route('You wanted a hand in the delivery.',
   'What kind of help do you most enjoy giving a teammate who is stuck?',
   ['company','support'],'I like sitting with someone and fixing a tricky problem together.'),
  'The tide was coming':route('You saw the conditions changing.',
   'When did a deadline change how you shared work with someone?',
   ['scope','boundaries'],'We split up the final edits to get a proposal out on time.'),
  'I wanted to help differently':route('You tried another way to help.',
   'How do you tell when a teammate needs space and when they need another pair of hands?',
   ['support','ownership'],'We agree on a check-in time and decide together then.'),
  'The next wave':route('Your attention was on the water.',
   'When did managing one risk at work leave less time for something else?',
   ['scope','recovery'],'I postponed a release to finish testing.'),
  'Where Yellow went':route('You were watching Yellow look for a route.',
   'How do you decide when to step in while someone works through a problem?',
   ['ownership','support'],'I let my teammate try a new approach before offering advice.'),
  'Just experimenting':beachOnly('You were trying out the beach. We can leave it there.')
 },
 layout:{
  'Some privacy':route('You wanted each crab to have somewhere of its own.',
   'Think of your last team. When did having your own space help, if it ever did?',
   ['focus','ownership'],'I needed a quiet morning to work out an idea before everyone started commenting.'),
  'Their different needs':route('You were thinking about what would suit each of them.',
   'When did people on your team need different things from you? What did you change?',
   ['flexibility','facilitation'],'One teammate hated brainstorming out loud. We started sharing the brief a day early so everyone could write first.'),
  'Trying out walls':beachOnly('You were trying out the sand. Let’s leave it on the beach.'),
  'Company':route('You wanted them to have each other nearby.',
   'When has working alongside someone changed how a project went for you?',
   ['company','support'],'I got stuck on a prototype for days. One afternoon with an engineer changed the whole approach.'),
  'One wall was easier':route('One wall saved you some work.',
   'When time was tight on a project, how did you decide what was enough?',
   ['scope','ownership'],'We dropped two features to give the team time to get the core flow right.'),
  'They just ended up there':beachOnly('That was where they wandered. We can leave it there.'),
  'They got along':route('That pair seemed happy together.',
   'Tell me about a time the people you worked with made a difference to the outcome.',
   ['company','support'],'I loved having someone I could sketch with before we committed to a plan.'),
  'A quieter corner':route('You left a quieter place for one of them.',
   'When have different ways of working helped people on your team?',
   ['flexibility','focus'],'Our designer needed time alone before crits. We moved them to the afternoon.'),
  'It just happened':beachOnly('Sometimes that’s just where they end up.')
 },
 join:{
  'Turning the water':route('You were watching where the water would go.',
   'When did spotting a risk early change what you worked on next?',
   ['recovery','scope'],'We delayed a feature and spent a week fixing the part that kept breaking.'),
  'Closing a room':route('You wanted those edges to meet.',
   'Think of a project that felt unfinished. What did you need in order to wrap it up?',
   ['craft','boundaries'],'We had finished the screens, but no one knew who would handle the edge cases.'),
  'Trying a shape':beachOnly('You were seeing how the shape would turn out. We can leave it there.')
 }
};
export const careerPath=(kind,chip)=>paths[kind]?.[chip]??null;

// Other moments retain their own tailored question. This optional list
// only appears AFTER a work reply. There is no text or personality classifier.
const byTheme={meaning:['ownership','focus'],start:['ownership','support'],loss:['scope','craft','recovery'],care:['feedback','boundaries','support']};
export function optionsFor(moment,answer){
 if(!answer?.followUp||answer.dismissed||answer.declined||answer.skipped||answer.corrected)return [];
 return careerPath(moment.kind,answer.chip)?.options??(byTheme[moment.theme]||[]).map(topic);
}
export function proposal(moment,answer,key){
 return optionsFor(moment,answer).find(x=>x.key===key)??null;
}
export function confirmed(moment,answer){
 if(!answer?.kept||!answer.workKey||answer.id!==moment.id)return null;
 return proposal(moment,answer,answer.workKey);
}
export function keptFor(record){
 return record.chosen.flatMap(m=>{
  const a=record.answers[m.id],item=confirmed(m,a);
  return item?[{...item,id:m.id,reason:a.text,example:a.followUp}]:[];
 });
}
