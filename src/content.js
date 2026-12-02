const lessons = [
  ["Assess","Read the patient"],
  ["Label","Name the parts"],
  ["Care","Change equipment"],
  ["Respond","Recognize distress"],
  ["Debrief","Review your decisions"]
];

const assessment = [
  ["breathing","Breathing and oxygenation","Respiratory rate is 18/min, SpO₂ 96% on room air through an HME, and breathing looks unlaboured. Assess work of breathing and airflow as well as the monitor."],
  ["airway","Tube and secretion check","The tube is centred and secure, with a clean inner cannula in place and a small amount of thin secretion. Check airflow, cough and secretion burden. Suction when clinically indicated and in line with the care plan and your role."],
  ["skin","Stoma, skin and ties","The dressing is dry and ties are secure. Look for redness, swelling, drainage, bleeding, skin injury or a displaced tube."],
  ["readiness","Orders, supervision and bedside kit","Confirm the care plan and your role with the preceptor. Check working suction, oxygen, emergency airway equipment and spare tubes of the same size and one size smaller per unit protocol."],
  ["person","Ask about comfort and communication","Alex points to the communication board: “I want to be able to talk to my daughter.” Agree on a yes/no signal and a stop signal. Ask about comfort and preferences before touching equipment."],
  ["oral","Check oral care and swallowing plan","Alex asks for mouth care. Check the mouth and oral care plan, ask what support Alex wants, and confirm the swallowing plan before offering food or drink."]
];

const anatomy = [
  ["stoma","Stoma","The opening from the skin into the trachea. Assess the surrounding skin and look for drainage, bleeding or irritation."],
  ["flange","Neck flange","The plate lies at the neck and provides anchor points for the securement ties."],
  ["ties","Trach ties","The ties secure the flange and help prevent accidental decannulation."],
  ["outer","Outer cannula","The curved tube sits in the trachea and maintains the airway. The patient scenario keeps this tube in place during routine care."],
  ["inner","Inner cannula","The removable liner fits inside the outer tube. Replacement or cleaning depends on the device and local protocol."],
  ["cuff","Inflatable cuff","An inflated cuff can form a seal inside the trachea. A speaking valve requires full deflation and a confirmed route for exhalation."],
  ["pilot","Pilot balloon","This connects to the cuff inflation line. A cuff manometer and the care plan guide pressure checks."],
];

const objectives = [
  ["inner","Replace the inner cannula"],
  ["dressing","Inspect the stoma and replace the dressing"],
  ["ties","Replace ties with a trained helper"],
  ["oxygen","Apply and remove humidified oxygen"],
  ["neb","Set up and finish nebulization"],
  ["valve","Run and finish a supervised speaking-valve trial"]
];

const equipment = [
  ["inner","Inner cannula","insert","remove"],
  ["dressing","Stoma dressing","Apply","Remove"],
  ["ties","Trach ties","Secure new","Unfasten"],
  ["hme","Heat-moisture exchanger","Attach","Remove"],
  ["oxygen","Humidified oxygen mask","Apply","Remove"],
  ["neb","Nebulizer with trach mask","Apply","Finish"],
  ["valve","One-way speaking valve","Attach","Finish trial"]
];

const responseRounds = [
  {
    prompt:"Alex is suddenly working hard to breathe. SpO₂ is 86%, RR 32/min, and airflow at the tube is reduced. What do you do immediately?",
    choices:[
      ["Start a nebulizer and wait for improvement.","A possible obstruction needs an urgent airway response. Call for help and support oxygenation immediately."],
      ["Call the emergency team, assess breathing and apply emergency oxygen to face and tracheostomy per protocol.","Correct. Call for airway help and support oxygenation while assessing breathing. In this case the patient has a tracheostomy and a potentially patent upper airway."],
      ["Replace the outer tube by yourself.","Escalate immediately and follow the tracheostomy emergency algorithm. An unassisted tube change can cost time and worsen the airway problem."]
    ], correct:1
  },
  {
    prompt:"The team is responding. Alex is breathing, but airflow remains poor. A heat-moisture exchanger and inner cannula are in place. What helps check for obstruction?",
    choices:[
      ["Remove the HME and check the inner cannula with the team as directed by the emergency algorithm.","The team removes the HME and the obstructed inner cannula. Airflow improves. Continue with the team’s airway and oxygenation plan."],
      ["Attach the speaking valve to test airflow.","A speaking valve adds resistance to exhalation if there is no patent route. It has no role as an emergency patency test."],
      ["Unfasten the ties to get a closer look.","Keep the tube secure. Follow the airway algorithm and check for a removable obstruction with trained help."]
    ], correct:0
  },
  {
    prompt:"Airflow has improved after the obstructed liner was removed. The team is managing the airway. What comes next?",
    choices:[
      ["Leave Alex to look for supplies.","Stay with Alex, reassess breathing and oxygenation, and communicate the response to the team."],
      ["Fit the speaking valve now that the saturation has improved.","A speaking-valve trial requires separate assessment, a confirmed exhalation route and an agreed plan."],
      ["Reassess breathing and SpO₂, report the response, and continue the team’s airway plan.","Correct. Keep reassessing. Document the cues, actions, response and escalation. If airflow stays poor or a suction catheter cannot pass, tell the team immediately and continue the emergency algorithm."]
    ], correct:2
  }
];

const references = [
  ["CNO · Scope of Practice","https://cno.org/Assets/CNO/Documents/Standard-and-Learning/Practice-Standards/49041-scope-of-practice.pdf","Authority, context and competence for RNs and RPNs. The linked standard is in effect for the December 2026 case."],
  ["CNO · Supporting Learners","https://www.cno.org/standards-learning/practice-support/practice-support-faqs/supporting-learners","Appropriate supervision and feedback in clinical learning."],
  ["RNAO · People-Centred Care","https://rnao.ca/bpg/guidelines/people-centred-care","Therapeutic relationships, shared decisions and care planning around the person’s goals."],
  ["RNAO · Oral Health","https://rnao.ca/bpg/guidelines/oral-health-supporting-adults-who-require-assistance","Assessment and person-centred oral care for adults who need assistance."],
  ["Intensive Care NSW · Adult acute-care tracheostomy","https://aci.health.nsw.gov.au/networks/icnsw/clinicians/acute-tracheostomy","Adult assessment, securement, bedside equipment, routine care and emergencies. Apply local Ontario policies in placement."],
  ["NTSP · Speaking valve trials","https://tracheostomy.org.uk/healthcare-staff/vocalisation/speaking-valve-trials","Cuff deflation, adequate upper-airway patency and supervised trials."],
  ["NTSP · Humidification and basic care","https://tracheostomy.org.uk/healthcare-staff/basic-care/humidification","Humidification and secretion management."],
  ["NTSP · Principles of Care","https://tracheostomy.org.uk/storage/files/Principles%20of%20Care%20for%20Adults%20living%20with%20a%20tracheostomy%20within%20a%20community%20setting.pdf#page=24","Nebulizer interfaces and removal of a one-way speaking valve before nebulization."],
  ["NTSP · Emergency algorithms","https://tracheostomy.org.uk/healthcare-staff/emergency-care/emergency-tracheostomy-laryngectomy","Adult emergency algorithms for tracheostomy and laryngectomy. The fictional patient has a tracheostomy."]
];
