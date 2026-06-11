(function exposeProjectPortfolio(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ProjectPortfolio = api;
}(typeof window !== 'undefined' ? window : globalThis, () => {
  const TECHNOLOGIES = [
    ['React.js', [/\breact(?:\.js|\s+js)?\b/i]],
    ['TypeScript', [/\btypescript\b/i]],
    ['JavaScript', [/\bjavascript\b/i]],
    ['HTML', [/\bhtml\b/i]],
    ['CSS', [/\bcss\b/i]],
    ['Bootstrap', [/\bbootstrap\b/i]],
    ['Node.js', [/\bnode(?:\.js|\s+js)?\b/i]],
    ['Express', [/\bexpress(?:\.js)?\b/i]],
    ['MongoDB', [/\bmongodb\b/i]],
    ['Python', [/\bpython\b/i]],
    ['FastAPI', [/\bfastapi\b|\bfast\s+api\b/i]],
    ['SQLite', [/\bsqlite\b/i]],
    ['Moodle', [/\bmoodle\b/i]],
    ['AWS', [/\baws\b/i]],
    ['OpenCV', [/\bopencv\b|\bopen\s+cv\b/i]],
    ['Git', [/\bgit\b/i]],
    ['Postman', [/\bpostman\b/i]],
  ];
  const TECHNOLOGY_DEFINITIONS = {
    'React.js': 'React.js is a JavaScript library for building reusable user interfaces',
    TypeScript: 'TypeScript adds type checking on top of JavaScript',
    JavaScript: 'JavaScript is the language I used for browser-side logic and interactions',
    'Node.js': 'Node.js runs JavaScript on the backend',
    Express: 'Express is a lightweight Node.js framework for building APIs',
    MongoDB: 'MongoDB stores data as flexible document-style records',
    Python: 'Python is a general-purpose language that is useful for APIs, processing, and computer vision',
    FastAPI: 'FastAPI is a Python framework for building APIs',
    SQLite: 'SQLite is a lightweight SQL database stored in a local file',
    OpenCV: 'OpenCV is a computer vision library for image and video processing',
  };

  function parseProjectPortfolio(text) {
    const source = String(text || '').replace(/\r/g, '');
    const headings = [...source.matchAll(
      /(?:^|\n)\s*PROJECT\s+(\d+)\s*(?:[-\u2013\u2014:]+)\s*([^\n]+)/gi,
    )];
    return headings.map((heading, index) => {
      const start = heading.index + heading[0].length;
      const end = headings[index + 1]?.index
        ?? findSectionEnd(source, start)
        ?? source.length;
      const rawHeading = heading[2].trim();
      const name = cleanProjectName(rawHeading);
      const block = source.slice(start, end);
      const qa = parseQuestionBlocks(block);
      const summary = findAnswer(qa, [
        /\bexplain\b.*\bproject\b/i,
        /\bexplain\s+lingualeap\b/i,
        /\bexplain\s+e\s*shark\s*tank\b/i,
        /\bexplain\s+your\s+ai\s+interview\b/i,
      ]) || firstUsefulParagraph(block);
      const stack = findAnswer(qa, [
        /\btechnolog(?:y|ies)\b/i,
        /\btech\s+stack\b/i,
      ]);
      const contribution = findAnswer(qa, [
        /\bwhat\s+did\s+you\s+work\s+on\b/i,
        /\byour\s+(?:role|contribution)\b/i,
        /\bwhat\s+did\s+you\s+build\b/i,
      ]);
      const challenges = findAnswer(qa, [/\bchallenge\b/i]);
      const features = findAnswer(qa, [/\bfeatures?\b/i]);
      const result = findAnswer(qa, [/\bresult\b|\boutcome\b/i])
        || deriveResult(summary, features);
      const projectText = [
        name,
        summary,
        stack,
        contribution,
        challenges,
        features,
        result,
      ].filter(Boolean).join(' ');

      return {
        id: slugify(name),
        name,
        aliases: getProjectAliases(name),
        strongest: /\bstrongest\b/i.test(rawHeading) || Number(heading[1]) === 1,
        problem: deriveProblem(summary),
        summary,
        stack,
        technologies: extractTechnologies(projectText),
        contribution,
        challenges,
        features,
        result,
      };
    }).filter((project) => project.name && project.summary);
  }

  function parseQuestionBlocks(block) {
    const matches = [...String(block || '').matchAll(
      /(?:^|\n)\s*(?:Q(?:\d+)?|Question)\s*:\s*(.+?)\n([\s\S]*?)(?=\n\s*(?:Q(?:\d+)?|Question)\s*:|\n\s*PROJECT\s+\d+|\n\s*PART\s+\d+|$)/gi,
    )];
    return matches.map((match) => ({
      question: cleanText(match[1]),
      answer: cleanProjectAnswer(match[2]),
    })).filter((entry) => entry.question && entry.answer);
  }

  function findAnswer(entries, patterns) {
    return entries.find((entry) => {
      return patterns.some((pattern) => pattern.test(entry.question));
    })?.answer || '';
  }

  function findSectionEnd(source, start) {
    const match = source.slice(start).match(/\n\s*PART\s+\d+\b/i);
    return match ? start + match.index : null;
  }

  function cleanProjectName(value) {
    const cleaned = cleanText(value)
      .replace(/\s*\((?:strongest|important|main)\)\s*/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const normalized = normalize(cleaned);
    if (normalized.includes('ai interview platform')) return 'AI Interview Platform';
    if (normalized.includes('lingualeap')) return 'LinguaLeap AI';
    if (normalized.includes('shark tank')) return 'E Shark Tank';
    if (normalized.includes('number plate') && normalized.includes('helmet')) {
      return 'Vehicle Number Plate and Helmet Detector';
    }
    return cleaned;
  }

  function cleanProjectAnswer(value) {
    return String(value || '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => {
        return line
          && !/^[\u26A0\uD83D\uDCA1]/u.test(line)
          && !/^(?:critical|important|memorize|safe answer)\b/i.test(line);
      })
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function firstUsefulParagraph(block) {
    return String(block || '')
      .split(/\n{2,}/)
      .map(cleanProjectAnswer)
      .find((part) => part.length >= 30 && !/^(?:Q\d*:|PART|PROJECT)/i.test(part))
      || '';
  }

  function deriveProblem(summary) {
    const sentences = splitSentences(summary);
    const explicit = sentences.find((sentence) => {
      return /\b(goal|instead of|problem|struggle|manual|practice)\b/i.test(sentence);
    });
    return explicit || sentences[0] || summary;
  }

  function deriveResult(summary, features) {
    const candidates = [...splitSentences(features), ...splitSentences(summary)];
    return candidates.reverse().find((sentence) => {
      return /\b(users?|automates?|feedback|reports?|practice|digital environment|monitoring)\b/i.test(sentence);
    }) || candidates[0] || '';
  }

  function extractTechnologies(text) {
    return TECHNOLOGIES
      .filter(([, patterns]) => patterns.some((pattern) => pattern.test(text)))
      .map(([name]) => name);
  }

  function getProjectAliases(name) {
    const normalized = normalize(name);
    const aliases = [name, normalized];
    if (normalized.includes('ai interview')) {
      aliases.push('AI Interview Platform', 'interview platform', 'mock interview project');
    }
    if (normalized.includes('lingualeap')) {
      aliases.push('LinguaLeap', 'language learning project', 'language platform');
    }
    if (normalized.includes('shark tank')) {
      aliases.push('E Shark Tank', 'Shark Tank project', 'startup pitch project');
    }
    if (normalized.includes('helmet') || normalized.includes('number plate')) {
      aliases.push(
        'helmet detector',
        'number plate detector',
        'vehicle detector',
        'traffic monitoring project',
      );
    }
    return [...new Set(aliases.map((alias) => String(alias).trim()).filter(Boolean))];
  }

  function planProjectQuestion(question, projects) {
    const portfolio = Array.isArray(projects) ? projects.filter(Boolean) : [];
    if (!portfolio.length) return null;
    const normalizedQuestion = normalize(question);
    const named = portfolio.filter((project) => {
      return project.aliases.some((alias) => {
        const normalizedAlias = normalize(alias);
        return normalizedAlias.length >= 5 && normalizedQuestion.includes(normalizedAlias);
      });
    });
    const mentionedTechnologies = TECHNOLOGIES
      .filter(([, patterns]) => patterns.some((pattern) => pattern.test(question)))
      .map(([name]) => name);
    const technologyUsage = mentionedTechnologies.length
      && (
        /\b(where|which|how)\b.*\buse(?:d)?\b/i.test(question)
        || /\buse(?:d)?\b.*\bprojects?\b/i.test(question)
        || /\bin\s+(?:your\s+)?projects?\b/i.test(question)
      );

    if (technologyUsage) {
      const candidates = named.length ? named : portfolio;
      const matches = candidates.filter((project) => {
        return mentionedTechnologies.some((technology) => {
          return project.technologies.includes(technology);
        });
      });
      if (matches.length) {
        return {
          type: 'technology-usage',
          projects: matches,
          technologies: mentionedTechnologies,
          includeDefinition: /\b(?:what is|define|explain)\b/i.test(question),
        };
      }
    }

    const requestedFields = getRequestedProjectFields(question);
    if (named.length) {
      if (requestedFields.length) {
        return {
          type: 'fields',
          projects: named.slice(0, 3),
          fields: requestedFields,
          technologies: [],
        };
      }
      return { type: 'named', projects: named.slice(0, 3), technologies: [] };
    }

    const projectMetaQuestion = /\barchitecture\b|\binternally\b|\bstate management\b|\bwebsite becomes slow\b|\bapi fails\b/i.test(question);
    const hasProjectIntent = !projectMetaQuestion && (
      /\b(?:tell me about|describe|walk me through|explain)\b.*\bprojects?\b/i.test(question)
      || /\bprojects?\b.*\b(?:built|made|worked on)\b/i.test(question)
      || /\b(?:what|which)\s+projects?\b/i.test(question)
      || requestedFields.length > 0 && /\bprojects?\b/i.test(question)
      || /^\s*projects?\s*[?.!]*\s*$/i.test(question)
      || /\bportfolio\b/i.test(question)
    );
    if (!hasProjectIntent) return null;

    if (/\bprojects\b|\ball\s+(?:of\s+)?(?:your\s+)?projects?\b/i.test(question)) {
      if (requestedFields.length) {
        return {
          type: 'fields',
          projects: portfolio,
          fields: requestedFields,
          technologies: [],
        };
      }
      return { type: 'all', projects: portfolio, technologies: [] };
    }

    const strongest = portfolio.find((project) => project.strongest) || portfolio[0];
    if (requestedFields.length) {
      return {
        type: 'fields',
        projects: [strongest],
        fields: requestedFields,
        technologies: [],
      };
    }
    return { type: 'strongest', projects: [strongest], technologies: [] };
  }

  function buildProjectAnswer(plan) {
    if (!plan?.projects?.length) return '';
    if (plan.type === 'all') return buildAllProjectsAnswer(plan.projects);
    if (plan.type === 'fields') {
      return buildProjectFieldsAnswer(plan.projects, plan.fields);
    }
    if (plan.type === 'technology-usage') {
      return buildTechnologyUsageAnswer(
        plan.projects,
        plan.technologies,
        plan.includeDefinition,
      );
    }
    return buildDetailedProjectAnswer(plan.projects[0]);
  }

  function buildAllProjectsAnswer(projects) {
    const sections = projects.map(buildProjectOverviewSection);
    const names = projects.map((project) => project.name).join(', ');
    return `Full Answer:\nI have worked on ${projects.length} main projects, and each one gave me experience with a different type of problem.\n\n${sections.join('\n\n')}\n\nShort Version:\nMy main projects are ${names}. Together, they gave me practical experience in frontend development, APIs, databases, Python, cloud hosting, and computer vision.`;
  }

  function buildProjectOverviewSection(project) {
    const purpose = firstSentence(project.problem || project.summary);
    const stack = project.technologies.join(', ') || firstSentence(project.stack);
    const contribution = firstSentence(project.contribution || project.summary);
    const result = firstSentence(project.result || project.features || '');
    const clauses = [
      `${project.name}: ${asSentence(purpose)}`,
      stack && `I used ${stripTrailingPeriod(stack)}.`,
      contribution && `My contribution was ${lowercaseOpening(contribution)}.`,
      result
        && normalize(result) !== normalize(purpose)
        && `The outcome was ${lowercaseOpening(result)}.`,
    ].filter(Boolean);
    let section = clauses.join(' ');
    if (countWords(section) < 40) {
      const detail = findAdditionalDetail(project, [purpose, contribution, result]);
      if (detail) section += ` ${asSentence(detail)}`;
    }
    return section;
  }

  function buildDetailedProjectAnswer(project) {
    const paragraphs = [
      project.summary,
      project.stack && `For the stack, ${lowercaseOpening(project.stack)}`,
      project.contribution && `My contribution was mainly ${lowercaseOpening(project.contribution)}`,
      project.challenges && `The main challenge was ${lowercaseOpening(project.challenges)}`,
      project.result && `The main outcome was ${lowercaseOpening(project.result)}`,
    ].filter(Boolean).map(asSentence);
    const short = [
      `${project.name} is ${lowercaseOpening(firstSentence(project.summary))}.`,
      project.technologies.length
        ? `I used ${project.technologies.slice(0, 6).join(', ')}.`
        : '',
      project.contribution
        ? `My main contribution was ${lowercaseOpening(firstSentence(project.contribution))}.`
        : '',
    ].filter(Boolean).join(' ');
    return `Full Answer:\n${paragraphs.join(' ')}\n\nShort Version:\n${asSentence(short)}`;
  }

  function buildTechnologyUsageAnswer(projects, technologies, includeDefinition) {
    const technologyLabel = technologies.join(' and ');
    const sections = projects.map((project) => {
      const stackContext = findSentenceContaining(
        project.stack || project.summary,
        technologies,
      );
      const contribution = firstSentence(project.contribution || project.summary);
      return `${project.name}: ${asSentence(stackContext || `${technologyLabel} was part of the project stack`)} My work was mainly ${lowercaseOpening(contribution)}.`;
    });
    const shortNames = projects.map((project) => project.name).join(', ');
    const definitions = includeDefinition
      ? technologies
        .map((technology) => TECHNOLOGY_DEFINITIONS[technology])
        .filter(Boolean)
        .map(asSentence)
        .join(' ')
      : '';
    return `Full Answer:\n${definitions ? `${definitions}\n\n` : ''}I used ${technologyLabel} in ${projects.length} relevant project${projects.length === 1 ? '' : 's'}.\n\n${sections.join('\n\n')}\n\nShort Version:\nI used ${technologyLabel} in ${shortNames}, mainly for the project work and responsibilities described in my notes.`;
  }

  function buildProjectFieldsAnswer(projects, fields) {
    const sections = projects.map((project) => {
      const details = fields.map((field) => {
        const value = project[field];
        if (!value) return '';
        const labels = {
          summary: 'The project',
          stack: 'The stack',
          contribution: 'My contribution',
          challenges: 'The main challenge',
          features: 'The main features',
          result: 'The outcome',
        };
        return `${labels[field]} was ${lowercaseOpening(value)}.`;
      }).filter(Boolean);
      if (!details.length) {
        return `${project.name}: My notes do not contain a confirmed answer for that part.`;
      }
      return `${project.name}: ${details.join(' ')}`;
    });
    const short = projects.map((project) => project.name).join(', ');
    return `Full Answer:\n${sections.join('\n\n')}\n\nShort Version:\nThese details cover ${short}, based only on the information saved in my interview notes.`;
  }

  function getRequestedProjectFields(question) {
    const fields = [];
    if (/\boverview\b|\bpurpose\b|\bwhat does (?:it|the project) do\b/i.test(question)) {
      fields.push('summary');
    }
    if (/\b(?:tech(?:nology|nologies)?|stack|tools?)\b/i.test(question)) fields.push('stack');
    if (/\b(?:contribut|your role|what did you do|what did you work|personally)\b/i.test(question)) {
      fields.push('contribution');
    }
    if (/\bchallenges?\b|\bdifficult\b|\bproblem faced\b/i.test(question)) fields.push('challenges');
    if (/\bfeatures?\b|\bfunctionality\b/i.test(question)) fields.push('features');
    if (/\bresults?\b|\boutcomes?\b|\bimpact\b/i.test(question)) fields.push('result');
    return [...new Set(fields)];
  }

  function normalize(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}+#.]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function slugify(value) {
    return normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function splitSentences(value) {
    return String(value || '')
      .split(/(?<=[.!?])\s+/)
      .map(cleanText)
      .filter(Boolean);
  }

  function firstSentence(value) {
    return splitSentences(value)[0] || cleanText(value);
  }

  function findSentenceContaining(value, terms) {
    const patterns = terms.map((term) => {
      const match = TECHNOLOGIES.find(([name]) => name === term);
      return match?.[1] || [];
    }).flat();
    return splitSentences(value).find((sentence) => {
      return patterns.some((pattern) => pattern.test(sentence));
    }) || '';
  }

  function findAdditionalDetail(project, excluded) {
    const excludedNormalized = new Set(excluded.filter(Boolean).map(normalize));
    const candidates = [
      ...splitSentences(project.features),
      ...splitSentences(project.challenges),
      ...splitSentences(project.summary).slice(1),
      ...splitSentences(project.contribution).slice(1),
    ];
    return candidates.find((candidate) => !excludedNormalized.has(normalize(candidate))) || '';
  }

  function cleanText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function takeWords(value, limit) {
    const words = cleanText(value).split(' ').filter(Boolean);
    return words.length <= limit
      ? words.join(' ')
      : `${words.slice(0, limit).join(' ')}...`;
  }

  function asSentence(value) {
    const text = cleanText(value);
    if (!text) return '';
    return /[.!?]$/.test(text) ? text : `${text}.`;
  }

  function stripTrailingPeriod(value) {
    return cleanText(value).replace(/[.!?]+$/, '');
  }

  function lowercaseOpening(value) {
    const text = stripTrailingPeriod(value);
    if (!text || /^[A-Z]{2}/.test(text)) return text;
    return `${text[0].toLowerCase()}${text.slice(1)}`;
  }

  function countWords(value) {
    return cleanText(value).split(' ').filter(Boolean).length;
  }

  return {
    parseProjectPortfolio,
    planProjectQuestion,
    buildProjectAnswer,
    buildProjectOverviewSection,
    countWords,
  };
}));
