
/* Mislevy, Almond & Lukas (2003), "A Brief Introduction to Evidence-Centered Design” https://onlinelibrary.wiley.com/doi/10.1002/j.2333-8504.2003.tb01908.x 
— the paper argues that an assessment is an argument for evidence, and should be designed BACKWARDS from teh claims you want to make about a student, not forwards from “good tasks” or “good responses”
— the problem is that every assessment can be broken down into: deterministic, multiple-choice, simplistic “knows or doesn’t know”, or open-ended, simulational, with infinite responses, thus making the bottleneck creating sense out of it.
— the authors argue in favor of EVIDENCE-CENTERED DESIGN (ECD): you design the assessment around three questions:
1. What knowledge or skills do we want to make claims about?
2. What behaviours would reveal them?
3. What tasks or situations would elicit those behaviours?
— the blueprint for an ECD assessment is called CONCEPTUAL ASSESSMENT FRAMEWORK. the framework is composed of models, each model with a specific question such as “what are we measuring” or “how do we measure it”.
The models are:
1. Student model -> What are we measuring -> What are the variables for the skills of interest?
2. Evidence model -> How do we measure it? -> The link from a students work to those variables
3. Task model -> Where do we measure it? -> The family of tasks that uphold the variables
4. Assembly model -> How much do we need to measure? -> How accurately each variable must be measured, how many variables per task
5. Presentation model -> How does it look? -> How tasks are rendered and presented to the user
6. Delivery system model -> How does it fit together? -> High-level overview, picking models, platform, security, environment, timing.

— the Evidence Model is the most important, as it contains the evidence RULES, which translate raw work into metrics, and the MEASUREMENT MODEL, which determine statistically how those observable metrics update belief about the student model variables. 

— So, to give a concrete example: “what are we measuring” is the student model. a simple student model wishes to characterize the student in terms of their degree of knowledge of a certain area, which is a probabilistic denomination. if a user is given a test with over 100 test items, we can estimate how correct she’ll be on the 100 questions based on the framework.
— the paper also goes over the DELIVERY CYCLE, which is the concrete flow any running assessment goes through.
1. Activity selection: choose a task
2. Presentation: show the task to the user, capture their input
3. Response processing: apply the evidence rules to extract observations from the task
4. Summary scoring: apply the measurement model to accumulate evidence accross tasks, which feeds back into activity selection

— to give a concrete example: suppose we’re hiring for a software engineer. The Student Model (what do we want to claim) informs us that we want them to find faults in code (bug spotting), understand the code, and fix the root cause of the bug rather than just patching symptoms. Then, Evidence Model would be asking what behaviors would stress test those skills. We could establish evidence rules (objective, concrete: does the code pass after their changes, how long did they take, how many edits outside of the faulty function). The Task Model would then ask what situations create the grounds for that testing? Tmplates, more than a single test: aways a 100-300 line program, one similar bug type, a similar distance between symptom and cause, a bug report which might be accurate or not. Assembly model would ask that each candidate gets four tasks, covering at least three bug types, with at least one where the symptom is far from the cause. Presentation would be a browsr editor with a terminal, recording every edit and command. 
— Then, step 2 (four step cycle) would be picking an activity, presenting it to the user, processing the response (reproduced the failure first: yes, edits outside faulty funcionts: X, hidden tests pass: no, fix was hard-coded etc), summary scoring on a non-deterministic distribution (fault localisation moves to ‘high” while fix quality moves towards “low”), and a new activity is selected.
— a fundamental idea of ECD is that test results are scored in a small Bayesian network, a diagram of variables connected by arrows where each arrow means “this influences the probability of that”, plus a table of numbers for each variable saying how strongly.  In the example above, is fault localisation is high, the chance they reproduce the bug first is at 90%, for example. 
— the bayesian network updates beliefs about a candidate in reverse. You see the behavior and then infer the skill: this reversal is Bayes’ theorem. So starting with any random candidate, each of their levels is equally likely (1/3), and as they fill out answers, it’s updated and transformed. The network unlocks the interoperability of vraiables: one behavior can invoke several different skills, and these skills can be linked to each other. It also tracks uncertainty, which is great. 

- thoughts: okay that was super cool but I dont know how it influences our work with games. I dont see how games are anything but a different modality of test? FPS might test reflexes for example, or Civ-style games decision making, but what is the magic sauce that *only* a game can provide? especially on this super soft skill world we’re talking about. Have to think and read more.
