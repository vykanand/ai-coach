const express = require('express');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

const app = express();
const port = process.env.PORT || 3000;
const publicDir = path.join(__dirname, 'public');

app.use(express.json({ limit: '10mb' }));

app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method.padEnd(6);
  const url = req.url;
  const ip = req.ip || req.connection.remoteAddress || 'unknown';

  console.log(`📥 ${timestamp} | ${method} | ${ip} → ${url}`);

  const originalEnd = res.end;
  const startTime = Date.now();

  res.end = function(chunk, encoding) {
    const duration = Date.now() - startTime;
    const status = res.statusCode;
    let statusIcon = '✅';

    if (status >= 400 && status < 500) {
      statusIcon = '⚠️ ';
    } else if (status >= 500) {
      statusIcon = '❌';
    } else if (status >= 300 && status < 400) {
      statusIcon = '🔀';
    }

    console.log(`📤 ${timestamp} | ${method} | ${status} ${statusIcon} | ${duration}ms | ${url}`);

    originalEnd.call(this, chunk, encoding);
  };

  next();
});

app.use(express.static(publicDir));

const dbDir = path.join(__dirname, 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const adapter = new FileSync(path.join(dbDir, 'db.json'));
const db = low(adapter);

db.defaults({ templates: [], sessions: [] }).write();

if (db.get('templates').value().length === 0) {
  const seedTemplates = [
    {
      id: 'banking-service',
      name: 'Banking Customer Service Excellence',
      industry: 'Banking',
      description: 'Handle customer inquiries, complaints, and service requests with professionalism and empathy.',
      mode: 'scenario',
      modules: [
        {
          id: 'm1', title: 'Customer with Billing Inquiry',
          type: 'scenario',
          content: 'A customer calls angrily about an overdraft fee they believe is unfair. They claim they had sufficient funds when they made the transaction.',
          options: [
            { id: 'a', text: 'Explain the bank policy and state the fee is valid', feedback: 'Too rigid. The customer needs empathy first.', score: 2 },
            { id: 'b', text: 'Apologize and immediately reverse the fee', feedback: 'Good intention but may not follow policy. Investigate first.', score: 3 },
            { id: 'c', text: 'Listen actively, acknowledge frustration, explain you will review the transaction and call them back', feedback: 'Excellent! You showed empathy and set clear expectations.', score: 5 },
            { id: 'd', text: 'Transfer to a supervisor immediately', feedback: 'Avoid transferring without first attempting to resolve.', score: 1 }
          ]
        },
        {
          id: 'm2', title: 'New Account Opening',
          type: 'scenario',
          content: 'A young professional wants to open their first checking account but is confused about the different options and fees.',
          options: [
            { id: 'a', text: 'Recommend the most premium account with highest fees', feedback: 'Not suitable for their needs. Understand their situation first.', score: 1 },
            { id: 'b', text: 'Ask about their monthly transactions, direct deposit, and savings goals before recommending', feedback: 'Perfect! Needs-based selling builds trust.', score: 5 },
            { id: 'c', text: 'Give them a brochure and tell them to read it', feedback: 'Too passive. Guide them through the process.', score: 2 },
            { id: 'd', text: 'Open a basic account and say they can upgrade later', feedback: 'Decent but lacks personalization.', score: 3 }
          ]
        },
        {
          id: 'm3', title: 'Fraud Alert Call',
          type: 'scenario',
          content: 'You detect suspicious activity on a customer\'s credit card. You need to call and inform them.',
          options: [
            { id: 'a', text: 'Call and immediately ask if they made the transactions', feedback: 'Okay but could cause unnecessary panic.', score: 3 },
            { id: 'b', text: 'Send an automated email alert and wait for them to call back', feedback: 'Too slow. Fraud requires immediate action.', score: 1 },
            { id: 'c', text: 'Call, verify their identity first, then calmly explain the detected activity and next steps', feedback: 'Excellent! Security first, clear communication.', score: 5 },
            { id: 'd', text: 'Block the card first, then try to reach them', feedback: 'Proactive security is good but confirm fraud first.', score: 4 }
          ]
        },
        {
          id: 'm4', title: 'Loan Application Follow-up',
          type: 'scenario',
          content: 'A small business owner applied for a loan a week ago. They call you daily asking for status updates. The application is still being processed.',
          options: [
            { id: 'a', text: 'Say it\'s still processing and ask them to be patient', feedback: 'Dismissive. They need reassurance.', score: 2 },
            { id: 'b', text: 'Give them a specific date and time for the next update, and proactively call them before they call you', feedback: 'Outstanding! Proactive communication reduces anxiety.', score: 5 },
            { id: 'c', text: 'Transfer to the loan processing department', feedback: 'Shifting responsibility instead of owning it.', score: 1 },
            { id: 'd', text: 'Check the system and give them whatever details you can find', feedback: 'Good effort but set expectations for follow-up.', score: 3 }
          ]
        }
      ]
    },
    {
      id: 'sales-cold-calling',
      name: 'Cold Calling Mastery',
      industry: 'Sales',
      description: 'Master the art of cold calling — from the first hello to closing interest.',
      mode: 'scenario',
      modules: [
        {
          id: 'm1', title: 'The First 10 Seconds',
          type: 'scenario',
          content: 'You\'re calling a decision-maker at a mid-size company. The phone rings and they answer: "Hello?"',
          options: [
            { id: 'a', text: '"Hi, this is [Name] from [Company]. How are you today?"', feedback: 'Too vague. They don\'t know why you\'re calling.', score: 2 },
            { id: 'b', text: '"Hi [Name], this is [Name] from [Company]. I help companies like yours reduce operational costs by 20%. Got 90 seconds?"', feedback: 'Strong opening! Value statement + respect for their time.', score: 5 },
            { id: 'c', text: '"Is this [Name]? I\'m selling [product]. Are you interested?"', feedback: 'Too direct and salesy. No value established.', score: 1 },
            { id: 'd', text: '"Hi [Name], I was hoping to email you some information about our services. Can I get your email?"', feedback: 'Weak. You\'re avoiding the conversation.', score: 1 }
          ]
        },
        {
          id: 'm2', title: 'Handling Objections',
          type: 'scenario',
          content: 'After your pitch, the prospect says: "We\'re happy with our current vendor. We\'re not looking to switch."',
          options: [
            { id: 'a', text: '"Okay, thanks for your time. I\'ll check back in 6 months."', feedback: 'Giving up too easily.', score: 1 },
            { id: 'b', text: '"I understand. Just out of curiosity, what do you like most about your current vendor?"', feedback: 'Great! Opens a discovery conversation.', score: 5 },
            { id: 'c', text: '"Our solution is much better than theirs. Let me tell you why."', feedback: 'Aggressive. You\'re dismissing their choice.', score: 2 },
            { id: 'd', text: '"Can I send you a comparison sheet?"', feedback: 'Passive. They said no, listen first.', score: 2 }
          ]
        },
        {
          id: 'm3', title: 'Getting Past the Gatekeeper',
          type: 'scenario',
          content: 'A receptionist answers: "Hello, [Company Name]. How may I direct your call?"',
          options: [
            { id: 'a', text: '"Can I speak to the decision-maker please?"', feedback: 'Too vague. Gatekeepers are trained to block this.', score: 1 },
            { id: 'b', text: '"Hi! This is [Name] from [Company]. I\'m following up on some research we did on your industry. Who handles your [area]?"', feedback: 'Smooth! Sound prepared and credible.', score: 5 },
            { id: 'c', text: '"Is [Name] available?"', feedback: 'Too familiar. You haven\'t established context.', score: 2 },
            { id: 'd', text: 'Hang up and try another time', feedback: 'Avoidance. Every call is an opportunity.', score: 1 }
          ]
        },
        {
          id: 'm4', title: 'Closing for Next Step',
          type: 'scenario',
          content: 'The conversation went well. The prospect seems interested. How do you close?',
          options: [
            { id: 'a', text: '"So, are you interested in buying?"', feedback: 'Too abrupt. You haven\'t built enough value.', score: 1 },
            { id: 'b', text: '"Based on what you shared, I think a 15-minute demo could show you exactly how we solve [their pain point]. Does Tuesday or Wednesday work better?"', feedback: 'Excellent! Specific, value-driven, and assumes interest.', score: 5 },
            { id: 'c', text: '"Let me send you some info and I\'ll call you next week."', feedback: 'Weak close. Delays the momentum.', score: 2 },
            { id: 'd', text: '"Can I add you to our newsletter?"', feedback: 'You lost the sale. Way too passive.', score: 1 }
          ]
        }
      ]
    },
    {
      id: 'real-estate-showing',
      name: 'Property Showing Mastery',
      industry: 'Real Estate',
      description: 'Learn how to conduct effective property showings that convert lookers into buyers.',
      mode: 'guide',
      modules: [
        {
          id: 'm1', title: 'Pre-Show Preparation',
          type: 'step',
          content: 'Review buyer profile, prepare property highlights, check access, arrive 15 min early. Open all curtains, turn on lights, set comfortable temperature.',
          stepComplete: 'I have prepared for the showing'
        },
        {
          id: 'm2', title: 'First Impressions',
          type: 'step',
          content: 'Greet buyers warmly. Start with curb appeal — highlight landscaping, entryway, neighborhood features. Let them take it in before talking.',
          stepComplete: 'I have mastered the first impression'
        },
        {
          id: 'm3', title: 'Feature-Benefit Framing',
          type: 'step',
          content: 'For every feature, state the benefit. "This kitchen has quartz countertops (feature) which means no sealing and easy maintenance (benefit)."',
          stepComplete: 'I can frame features as benefits'
        },
        {
          id: 'm4', title: 'Handling Objections on Site',
          type: 'step',
          content: 'When buyer says "this room is small", respond: "It\'s cozy, but notice how the layout flows into the living area — perfect for entertaining."',
          stepComplete: 'I can handle objections gracefully'
        },
        {
          id: 'm5', title: 'Closing the Showing',
          type: 'step',
          content: 'Ask for feedback during the showing. End with: "On a scale of 1-10, how does this feel compared to what you\'re looking for?" Schedule follow-up.',
          stepComplete: 'I can close showings effectively'
        }
      ]
    },
    {
      id: 'insurance-needs',
      name: 'Insurance Needs Assessment',
      industry: 'Insurance',
      description: 'Learn to assess client needs and recommend appropriate insurance products.',
      mode: 'quiz',
      modules: [
        {
          id: 'm1', title: 'Needs Analysis Basics',
          type: 'question',
          content: 'What is the first step in a needs-based insurance assessment?',
          options: [
            { id: 'a', text: 'Recommend the most popular policy', feedback: 'Wrong. Needs assessment comes before recommendations.', score: 0 },
            { id: 'b', text: 'Ask open-ended questions about their financial situation and goals', feedback: 'Correct! Understand their world first.', score: 1 },
            { id: 'c', text: 'Explain all product features', feedback: 'Wrong. Features without context are meaningless.', score: 0 },
            { id: 'd', text: 'Discuss pricing options', feedback: 'Wrong. Price discussion comes after value is established.', score: 0 }
          ]
        },
        {
          id: 'm2', title: 'Life Insurance',
          type: 'question',
          content: 'Which client profile is the BEST candidate for term life insurance?',
          options: [
            { id: 'a', text: 'A 65-year-old retiree with paid-off mortgage and no dependents', feedback: 'Wrong. Term life is for temporary coverage needs.', score: 0 },
            { id: 'b', text: 'A 35-year-old parent with young children and a mortgage', feedback: 'Correct! Term life covers their highest-risk years.', score: 1 },
            { id: 'c', text: 'A wealthy investor seeking tax-advantaged savings', feedback: 'Wrong. That\'s better suited for whole life or investments.', score: 0 },
            { id: 'd', text: 'A single person with no debts', feedback: 'Wrong. Minimal need for death benefit.', score: 0 }
          ]
        },
        {
          id: 'm3', title: 'Health Insurance',
          type: 'question',
          content: 'A client says they want the lowest monthly premium. What should you do?',
          options: [
            { id: 'a', text: 'Show them the cheapest plan available', feedback: 'Wrong. Low premium often means high deductible.', score: 0 },
            { id: 'b', text: 'Explain the trade-off between premium and out-of-pocket costs, then assess their health needs and risk tolerance', feedback: 'Correct! Educate before recommending.', score: 1 },
            { id: 'c', text: 'Tell them all plans are basically the same', feedback: 'Wrong. Misleading and unprofessional.', score: 0 },
            { id: 'd', text: 'Recommend a high-deductible plan with an HSA', feedback: 'Potentially good but only if appropriate for their situation.', score: 0 }
          ]
        },
        {
          id: 'm4', title: 'Handling Price Objections',
          type: 'question',
          content: 'A client says "this is too expensive." What is the BEST response?',
          options: [
            { id: 'a', text: 'Show them cheaper options immediately', feedback: 'Wrong. You\'re confirming price is the only concern.', score: 0 },
            { id: 'b', text: '"I understand. Let\'s revisit what coverage matters most to you and see what we can prioritize."', feedback: 'Correct! Reframe around value and priorities.', score: 1 },
            { id: 'c', text: '"It\'s actually very reasonable for the coverage."', feedback: 'Defensive. You\'re not addressing their concern.', score: 0 },
            { id: 'd', text: 'Offer a discount', feedback: 'Wrong. Undermines your value and their trust.', score: 0 }
          ]
        }
      ]
    },
    {
      id: 'leadership-feedback',
      name: 'Giving Effective Feedback',
      industry: 'Leadership',
      description: 'Master the art of giving constructive feedback that motivates and develops your team.',
      mode: 'scenario',
      modules: [
        {
          id: 'm1', title: 'Correcting an Error',
          type: 'scenario',
          content: 'A team member submitted a report with significant errors. This is the second time this has happened. How do you address it?',
          options: [
            { id: 'a', text: '"Your report had errors again. Be more careful next time."', feedback: 'Too harsh and lacks guidance.', score: 1 },
            { id: 'b', text: '"I noticed some errors in the report. Let\'s sit down and go through it together so we can create a checklist for next time."', feedback: 'Excellent! Constructive, supportive, and solution-oriented.', score: 5 },
            { id: 'c', text: 'Fix the errors yourself and say nothing', feedback: 'Avoidance. They won\'t learn and you\'ll resent it.', score: 1 },
            { id: 'd', text: 'Send an email about quality standards to the whole team', feedback: 'Passive-aggressive. Address the individual directly.', score: 1 }
          ]
        },
        {
          id: 'm2', title: 'Praising Good Work',
          type: 'scenario',
          content: 'A junior team member went above and beyond on a project, delivering ahead of schedule with exceptional quality.',
          options: [
            { id: 'a', text: '"Good job."', feedback: 'Too vague. They won\'t know what to repeat.', score: 2 },
            { id: 'b', text: '"The way you handled the client presentation was outstanding. Your preparation and confidence really showed. What did you learn from this?"', feedback: 'Perfect! Specific, behavioral, and reinforces growth.', score: 5 },
            { id: 'c', text: 'Give them a bonus but don\'t say anything specific', feedback: 'The bonus is nice but without specific feedback they won\'t know what to replicate.', score: 3 },
            { id: 'd', text: 'Wait for the annual review to mention it', feedback: 'Too late. Feedback should be immediate.', score: 1 }
          ]
        },
        {
          id: 'm3', title: 'Team Member Losing Motivation',
          type: 'scenario',
          content: 'A previously high-performing team member has been disengaged, missing deadlines and showing up late. How do you approach this?',
          options: [
            { id: 'a', text: 'Write them up formally for the missed deadlines', feedback: 'Punitive without understanding the root cause.', score: 1 },
            { id: 'b', text: 'Ask them casually if everything is okay', feedback: 'Good start but too vague to address work performance.', score: 3 },
            { id: 'c', text: 'Schedule a private 1:1. Start by acknowledging their past contributions, express concern about recent changes, and ask open-ended questions about how they\'re doing', feedback: 'Excellent! Shows care, opens dialogue, and addresses the issue directly.', score: 5 },
            { id: 'd', text: 'Ignore it and hope it improves', feedback: 'Avoidance. Problems don\'t fix themselves.', score: 1 }
          ]
        },
        {
          id: 'm4', title: 'Delegating a Critical Task',
          type: 'scenario',
          content: 'You need to delegate an important client presentation to a team member who has never done one before. They seem nervous.',
          options: [
            { id: 'a', text: 'Do it yourself to ensure quality', feedback: 'You\'re not developing your team.', score: 2 },
            { id: 'b', text: '"You\'re doing the presentation. Figure it out."', feedback: 'No support. Sets them up to fail.', score: 1 },
            { id: 'c', text: '"I\'d like you to lead this presentation. I\'ll share a template, we can rehearse together, and I\'ll be there to support you. How does that sound?"', feedback: 'Perfect! Clear expectations + support + autonomy.', score: 5 },
            { id: 'd', text: 'Ask them if they want to do it', feedback: 'Too optional. You\'re the leader — decide and support.', score: 2 }
          ]
        }
      ]
    },
    {
      id: 'hospitality-service',
      name: 'Hospitality Guest Service Excellence',
      industry: 'Hospitality',
      description: 'Deliver world-class guest experiences from check-in to check-out.',
      mode: 'scenario',
      modules: [
        {
          id: 'm1', title: 'Guest Complaint About Room',
          type: 'scenario',
          content: 'A guest at check-in says their room smells like smoke and they specifically requested a non-smoking room. They are visibly upset.',
          options: [
            { id: 'a', text: '"I\'m sorry. Let me see what rooms we have available."', feedback: 'Okay but lacks warmth and urgency.', score: 3 },
            { id: 'b', text: '"I completely understand your frustration. Let me personally find you the best available room and I\'ll have someone bring you a complimentary welcome tray. Is there anything else I can do?"', feedback: 'Outstanding! Ownership + empathy + recovery gesture.', score: 5 },
            { id: 'c', text: '"That\'s strange. Are you sure you booked non-smoking?"', feedback: 'Never question the guest. Empathy first.', score: 1 },
            { id: 'd', text: 'Call housekeeping to ask about the room', feedback: 'Guest is waiting while you investigate. Handle it faster.', score: 2 }
          ]
        },
        {
          id: 'm2', title: 'VIP Guest Arrival',
          type: 'scenario',
          content: 'A VIP guest who stays frequently is arriving. You know they prefer a top-floor room with a city view and like having fresh flowers in the room.',
          options: [
            { id: 'a', text: 'Handle check-in as normal — they\'re a regular and know the process', feedback: 'Missed opportunity. VIPs expect personalized recognition.', score: 1 },
            { id: 'b', text: 'Pre-assign their preferred room, ensure flowers are placed, personally greet them by name at check-in, and acknowledge their loyalty', feedback: 'Perfect! Anticipating needs is the hallmark of great service.', score: 5 },
            { id: 'c', text: 'Upgrade them to a suite without asking', feedback: 'Nice gesture but flowers show more personal attention.', score: 3 },
            { id: 'd', text: 'Send an email before arrival asking if they have any special requests', feedback: 'Good but too late if they arrive today.', score: 2 }
          ]
        }
      ]
    }
  ];

  db.get('templates').push(...seedTemplates).write();
}

app.get('/api/coach/templates', (req, res) => {
  const templates = db.get('templates').value();
  const list = templates.map(t => ({
    id: t.id, name: t.name, industry: t.industry,
    description: t.description, mode: t.mode,
    modules: t.modules.length
  }));
  res.json({ success: true, data: list });
});

app.get('/api/coach/templates/:id', (req, res) => {
  const template = db.get('templates').find({ id: req.params.id }).value();
  if (!template) return res.status(404).json({ success: false, error: 'Template not found' });
  res.json({ success: true, data: template });
});

app.post('/api/coach/templates', (req, res) => {
  const tpl = req.body;
  if (!tpl.id || !tpl.name) return res.status(400).json({ success: false, error: 'id and name required' });

  const existing = db.get('templates').find({ id: tpl.id }).value();
  if (existing) {
    db.get('templates').find({ id: tpl.id }).assign(tpl).write();
  } else {
    db.get('templates').push(tpl).write();
  }
  res.json({ success: true, data: tpl });
});

app.delete('/api/coach/templates/:id', (req, res) => {
  db.get('templates').remove({ id: req.params.id }).write();
  res.json({ success: true });
});

app.get('/api/coach/sessions', (req, res) => {
  const sessions = db.get('sessions').value();
  const list = sessions.map(s => {
    const tpl = db.get('templates').find({ id: s.templateId }).value();
    return {
      id: s.id, templateId: s.templateId,
      templateName: tpl ? tpl.name : 'Unknown',
      industry: tpl ? tpl.industry : '',
      employee: s.employee, status: s.status,
      score: s.score, maxScore: s.maxScore,
      progress: s.progress, total: s.total,
      startedAt: s.startedAt, completedAt: s.completedAt
    };
  });
  res.json({ success: true, data: list });
});

app.post('/api/coach/sessions', (req, res) => {
  const { templateId, employee } = req.body;
  if (!templateId || !employee) return res.status(400).json({ success: false, error: 'templateId and employee required' });

  const template = db.get('templates').find({ id: templateId }).value();
  if (!template) return res.status(404).json({ success: false, error: 'Template not found' });

  const session = {
    id: 'sess-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    templateId,
    employee,
    status: 'in-progress',
    currentModule: 0,
    answers: [],
    score: 0,
    maxScore: 0,
    progress: 0,
    total: template.modules.length,
    startedAt: new Date().toISOString(),
    completedAt: null
  };

  db.get('sessions').push(session).write();
  res.json({ success: true, data: session });
});

app.get('/api/coach/sessions/:id', (req, res) => {
  const session = db.get('sessions').find({ id: req.params.id }).value();
  if (!session) return res.status(404).json({ success: false, error: 'Session not found' });

  const template = db.get('templates').find({ id: session.templateId }).value();
  res.json({ success: true, data: { session, template } });
});

app.post('/api/coach/sessions/:id/answer', (req, res) => {
  const { moduleId, optionId } = req.body;
  if (!moduleId || !optionId) return res.status(400).json({ success: false, error: 'moduleId and optionId required' });

  const session = db.get('sessions').find({ id: req.params.id }).value();
  if (!session) return res.status(404).json({ success: false, error: 'Session not found' });

  const template = db.get('templates').find({ id: session.templateId }).value();
  const module = template.modules.find(m => m.id === moduleId);
  if (!module) return res.status(404).json({ success: false, error: 'Module not found' });

  const option = module.options ? module.options.find(o => o.id === optionId) : null;
  const score = option ? option.score : 0;
  const maxScore = module.options ? Math.max(...module.options.map(o => o.score)) : 0;

  const existingAnswer = session.answers.find(a => a.moduleId === moduleId);
  if (existingAnswer) {
    session.score -= existingAnswer.score || 0;
    session.maxScore -= existingAnswer.maxScore || 0;
    existingAnswer.optionId = optionId;
    existingAnswer.score = score;
    existingAnswer.maxScore = maxScore;
  } else {
    session.answers.push({ moduleId, optionId, score, maxScore });
  }

  session.score = session.answers.reduce((sum, a) => sum + (a.score || 0), 0);
  session.maxScore = session.answers.reduce((sum, a) => sum + (a.maxScore || 0), 0);
  session.progress = session.answers.length;

  db.get('sessions').find({ id: req.params.id }).assign(session).write();
  res.json({
    success: true,
    data: {
      score, maxScore, feedback: option ? option.feedback : null,
      session: {
        progress: session.progress,
        total: session.total,
        score: session.score,
        maxScore: session.maxScore,
        status: session.status
      }
    }
  });
});

app.post('/api/coach/sessions/:id/next', (req, res) => {
  const session = db.get('sessions').find({ id: req.params.id }).value();
  if (!session) return res.status(404).json({ success: false, error: 'Session not found' });

  const template = db.get('templates').find({ id: session.templateId }).value();
  const nextModule = session.currentModule + 1;

  if (nextModule >= template.modules.length) {
    session.status = 'completed';
    session.completedAt = new Date().toISOString();
    session.progress = template.modules.length;
  }

  session.currentModule = nextModule >= template.modules.length ? session.currentModule : nextModule;
  db.get('sessions').find({ id: req.params.id }).assign(session).write();

  res.json({ success: true, data: session });
});

app.post('/api/coach/sessions/:id/complete-step', (req, res) => {
  const { moduleId } = req.body;
  if (!moduleId) return res.status(400).json({ success: false, error: 'moduleId required' });

  const session = db.get('sessions').find({ id: req.params.id }).value();
  if (!session) return res.status(404).json({ success: false, error: 'Session not found' });

  const existingAnswer = session.answers.find(a => a.moduleId === moduleId);
  if (!existingAnswer) {
    session.answers.push({ moduleId, optionId: 'completed', score: 1, maxScore: 1 });
    session.score = session.answers.reduce((sum, a) => sum + (a.score || 0), 0);
    session.maxScore = session.answers.reduce((sum, a) => sum + (a.maxScore || 0), 0);
    session.progress = session.answers.length;
  }

  const template = db.get('templates').find({ id: session.templateId }).value();
  const nextModule = session.currentModule + 1;

  if (nextModule >= template.modules.length) {
    session.status = 'completed';
    session.completedAt = new Date().toISOString();
    session.progress = template.modules.length;
  }

  session.currentModule = nextModule >= template.modules.length ? session.currentModule : nextModule;
  db.get('sessions').find({ id: req.params.id }).assign(session).write();

  res.json({ success: true, data: session });
});

app.delete('/api/coach/sessions/:id', (req, res) => {
  db.get('sessions').remove({ id: req.params.id }).write();
  res.json({ success: true });
});

app.get('/api/coach/stats', (req, res) => {
  const templates = db.get('templates').value();
  const sessions = db.get('sessions').value();
  const completed = sessions.filter(s => s.status === 'completed');
  const inProgress = sessions.filter(s => s.status === 'in-progress');

  res.json({
    success: true,
    data: {
      totalTemplates: templates.length,
      totalSessions: sessions.length,
      completedSessions: completed.length,
      inProgressSessions: inProgress.length,
      industries: [...new Set(templates.map(t => t.industry))],
      avgScore: completed.length > 0
        ? Math.round(completed.reduce((sum, s) => sum + (s.maxScore > 0 ? (s.score / s.maxScore) * 100 : 0), 0) / completed.length)
        : 0
    }
  });
});

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat';

app.post('/api/chat', async (req, res) => {
  try {
    const { messages, persona, sessionId } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, error: 'messages array required' });
    }

    const systemMsg = persona?.systemPrompt || 'You are a helpful AI coach.';
    const fullMessages = [
      { role: 'system', content: systemMsg },
      ...messages
    ];

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'AI Coach Utility'
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: fullMessages,
        temperature: 0.7,
        max_tokens: 1024,
        stream: true
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('OpenRouter error:', response.status, errText);
      return res.status(response.status).json({ success: false, error: 'AI service error', detail: errText });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') { res.write('data: [DONE]\n\n'); continue; }
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';
            if (content) res.write(`data: ${JSON.stringify({ token: content })}\n\n`);
          } catch (e) {}
        }
      }
    } finally {
      res.end();
    }
  } catch (err) {
    console.error('Chat proxy error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: err.message });
    } else {
      res.end();
    }
  }
});

app.use((req, res) => {
  res.status(404).send('404 Not Found');
});

app.use((error, req, res, next) => {
  console.error(`💥 SERVER ERROR:`, error.message);
  res.status(500).json({ success: false, error: 'Internal Server Error' });
});

const killProcessesOnPort = (port) => {
  return new Promise((resolve) => {
    const isWindows = process.platform === 'win32';

    if (isWindows) {
      exec(`netstat -ano | findstr :${port}`, (error, stdout) => {
        if (error || !stdout) {
          console.log(`✓ No processes found running on port ${port}`);
          return resolve();
        }

        const lines = stdout.split('\n').filter(line => line.includes(':' + port));
        const pids = [...new Set(lines.map(line => {
          const parts = line.trim().split(/\s+/);
          return parts[parts.length - 1];
        }).filter(pid => pid && pid !== '0'))];

        if (pids.length === 0) {
          console.log(`✓ No processes found running on port ${port}`);
          return resolve();
        }

        console.log(`🔄 Found ${pids.length} process(es) on port ${port}, killing PIDs: ${pids.join(', ')}`);

        let killedCount = 0;
        pids.forEach(pid => {
          exec(`taskkill /F /PID ${pid}`, (killError) => {
            killedCount++;
            if (killError) {
              console.log(`⚠️  Could not kill PID ${pid}: ${killError.message}`);
            } else {
              console.log(`✓ Killed process PID ${pid}`);
            }

            if (killedCount === pids.length) {
              setTimeout(() => resolve(), 1000);
            }
          });
        });
      });
    } else {
      exec(`lsof -ti:${port}`, (error, stdout) => {
        if (error || !stdout) {
          console.log(`✓ No processes found running on port ${port}`);
          return resolve();
        }

        const pids = stdout.trim().split('\n').filter(pid => pid);
        console.log(`🔄 Found ${pids.length} process(es) on port ${port}, killing PIDs: ${pids.join(', ')}`);

        exec(`kill -9 ${pids.join(' ')}`, (killError) => {
          if (killError) {
            console.log(`⚠️  Error killing processes: ${killError.message}`);
          } else {
            console.log(`✓ Killed ${pids.length} process(es)`);
          }
          setTimeout(() => resolve(), 1000);
        });
      });
    }
  });
};

const displayEnvironmentInfo = () => {
  console.log('\n' + '='.repeat(50));
  console.log('🚀 SERVER STARTUP INFORMATION');
  console.log('='.repeat(50));
  console.log(`📅 Timestamp: ${new Date().toISOString()}`);
  console.log(`🖥️  Platform: ${process.platform} (${process.arch})`);
  console.log(`⚡ Node.js: ${process.version}`);
  console.log(`📁 Working Directory: ${process.cwd()}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔌 Port: ${port}`);
  console.log(`🏠 Host: localhost`);

  if (process.env.VERCEL || process.env.VERCEL_ENV) {
    console.log(`☁️  Deployment: Vercel (Serverless)`);
    console.log(`📦 Vercel Environment: ${process.env.VERCEL_ENV || 'unknown'}`);
    console.log(`🌐 Vercel URL: ${process.env.VERCEL_URL || 'unknown'}`);
  } else {
    console.log(`🖱️  Deployment: Local Development Server`);
  }

  console.log(`💾 Memory Usage: ${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`);
  console.log('='.repeat(50) + '\n');
};

const startServer = () => {
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`✅ Server successfully started!`);
    console.log(`🌐 Access your application at: http://localhost:${port}`);
    console.log(`📂 Serving static files from: ${publicDir}`);
    console.log(`📋 Coach app: http://localhost:${port}/coach/`);
    console.log('\n🔍 Real-time Request Logging:');
    console.log('   📥 Incoming requests | 📤 Response status | 🚫 404 errors | ❌ Server errors');
    console.log(`\n⏹️  Press Ctrl+C to stop the server\n`);
  });

  server.on('error', (error) => {
    console.error('\n❌ SERVER ERROR:');
    console.error('='.repeat(30));

    if (error.code === 'EADDRINUSE') {
      console.error(`🚫 Port ${port} is already in use!`);
      console.error(`💡 Try running the server again, it will automatically kill existing processes.`);
    } else if (error.code === 'EACCES') {
      console.error(`🔒 Permission denied to bind to port ${port}`);
      console.error(`💡 Try using a different port or run with administrator privileges.`);
    } else {
      console.error(`🔥 Error: ${error.message}`);
      console.error(`📋 Code: ${error.code}`);
    }

    console.error('='.repeat(30));
    process.exit(1);
  });

  const shutdown = (signal) => {
    console.log(`\n🛑 Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      console.log('✅ Server stopped successfully');
      process.exit(0);
    });

    setTimeout(() => {
      console.log('⚠️  Forcing server shutdown...');
      process.exit(1);
    }, 5000);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
};

const isVercel = process.env.VERCEL || process.env.VERCEL_ENV;

if (isVercel) {
  displayEnvironmentInfo();
  console.log('☁️  Exporting app for Vercel serverless deployment...');
  module.exports = app;
} else {
  displayEnvironmentInfo();

  console.log('🔍 Checking for existing processes on port ' + port + '...');
  killProcessesOnPort(port).then(() => {
    console.log('🚀 Starting local development server...\n');
    startServer();
  }).catch((error) => {
    console.error('❌ Error during startup:', error);
    process.exit(1);
  });
}
