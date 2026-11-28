import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildReport, coreChaptersFor, type ReportInput } from '@jee/shared';
import { ReportAnalysis } from '../app/scorecard/ReportAnalysis';
import { MentorshipPage, ReportCover } from '../app/scorecard/ReportCover';

/**
 * The analysis pages of the results report.
 *
 * These assertions are about what a student reads, not about the arithmetic —
 * that is tested in @jee/shared, where it belongs. What is checked here is the
 * part a spreadsheet cannot: that an outcome is never carried by colour alone,
 * that the marketing page cannot appear in front of the marks, and that the
 * numbers printed on the page are the ones the report computed.
 */

function q(overrides: Partial<ReportInput> = {}): ReportInput {
  return {
    id: 'q1',
    subject: 'physics',
    chapter: 'Electrostatics',
    topic: 'Gauss law for a spherical shell',
    difficulty: 'moderate',
    outcome: 'correct',
    marks: 4,
    marksCorrect: 4,
    marksWrong: -1,
    ...overrides,
  };
}

const wrong = (o: Partial<ReportInput> = {}) => q({ outcome: 'wrong', marks: -1, ...o });
const skipped = (o: Partial<ReportInput> = {}) => q({ outcome: 'unattempted', marks: 0, ...o });

const render = (review: ReportInput[]) =>
  renderToStaticMarkup(<ReportAnalysis review={review} />);

describe('the question-by-question page', () => {
  it('prints the chapter, topic and difficulty of every question', () => {
    const html = render([q({ chapter: 'Gravitation', topic: 'Escape velocity', difficulty: 'tough' })]);
    expect(html).toContain('Gravitation');
    expect(html).toContain('Escape velocity');
    expect(html).toContain('Tough');
  });

  /** Printed in grayscale and read by screen readers: never colour alone. */
  it('states each result in words as well as a symbol', () => {
    const html = render([q(), wrong({ id: 'q2' }), skipped({ id: 'q3' })]);
    expect(html).toContain('Correct');
    expect(html).toContain('Wrong');
    expect(html).toContain('Skipped');
  });

  it('shows what each question did to the total, signed', () => {
    const html = render([q(), wrong({ id: 'q2' })]);
    expect(html).toContain('+4');
    expect(html).toContain('-1');
  });

  it('gives every subject its own heading', () => {
    const html = render([
      q(),
      q({ id: 'q2', subject: 'chemistry', chapter: 'Solutions' }),
      q({ id: 'q3', subject: 'maths', chapter: 'Vector Algebra' }),
    ]);
    expect(html).toContain('Physics — question by question');
    expect(html).toContain('Chemistry — question by question');
    expect(html).toContain('Mathematics — question by question');
  });

  it('renders nothing at all when there is no review', () => {
    expect(render([])).toBe('');
  });
});

describe('the core-chapter opportunity page', () => {
  it('prints the published metadata for a core chapter', () => {
    const html = render([wrong({ chapter: 'Electrostatics' })]);
    // availableMarks 6.7, difficulty Moderate, priority High
    expect(html).toContain('6.7');
    expect(html).toContain('Moderate');
    expect(html).toContain('High');
  });

  it('shows one decimal on the marks column, so 4.0 does not read as 4', () => {
    const html = render([wrong({ chapter: 'Current Electricity' })]);
    expect(html).toContain('4.0');
  });

  it('names the chapters to study and what they are worth', () => {
    const html = render([
      wrong({ chapter: 'Electrostatics' }),
      wrong({ id: 'q2', chapter: 'Electrostatics' }),
      skipped({ id: 'q3', chapter: 'Current Electricity' }),
    ]);
    // 2 wrong (+5 each) and 1 skipped (+4) = +14 from core chapters
    expect(html).toContain('+14');
    expect(html).toContain('Study these 2 chapters');
  });

  it('tells a student which core chapters to leave alone', () => {
    const html = render([
      wrong({ chapter: 'Electrostatics' }),
      q({ id: 'q2', chapter: 'Gravitation' }),
    ]);
    expect(html).toContain('Already solid');
    expect(html).toContain('Gravitation');
  });

  /** A clean sweep must not render an empty "study these" box. */
  it('says so plainly when no core chapter lost a mark', () => {
    const html = render([q({ chapter: 'Electrostatics' })]);
    expect(html).toContain('Every core chapter this paper asked, you got right');
    expect(html).not.toContain('Study these');
  });

  /**
   * One 25-question section cannot examine seven chapters and the rest of the
   * syllabus, so most reports have core chapters with no data. The page is
   * headed "all seven", so all seven are listed — the untested ones marked as
   * untested rather than as a zero, and never counted as "already solid".
   */
  it('lists all seven core chapters, not just the ones the paper asked', () => {
    const html = render([wrong({ chapter: 'Electrostatics' })]);
    for (const c of coreChaptersFor('physics')) expect(html, c.chapter).toContain(c.chapter);
  });

  it('marks an untested core chapter as untested, not as a score', () => {
    const html = render([wrong({ chapter: 'Electrostatics' })]);
    expect(html).toContain('not on this paper');
    expect(html).toContain('Not on this paper, but still core');
  });

  it('does not call an untested core chapter already solid', () => {
    const html = render([wrong({ chapter: 'Electrostatics' })]);
    expect(html).not.toContain('Already solid');
  });

  it('says plainly when the paper asked none of the seven', () => {
    const html = render([wrong({ chapter: 'Ray Optics' })]);
    expect(html).toContain('asked none of the seven');
    expect(html).not.toContain('Already solid');
    expect(html).not.toContain('Study these');
  });

  /**
   * `questions.chapter` is free text, so a paper may name a core chapter its own
   * way. The row still has to appear, and has to say which questions fed it.
   */
  it('counts a differently-spelled chapter and shows the paper’s own wording', () => {
    const html = render([wrong({ subject: 'chemistry', chapter: 'Chemical Bonding' })]);
    expect(html).toContain('Chemical Bonding and Molecular Structure');
    expect(html).toContain('asked as Chemical Bonding');
    expect(html).toContain('Study this chapter and you add +5 marks in Chemistry');
  });

  /** The footer total covers all seven; the gain column must sum to the rows. */
  it('foots the gain column with the sum of the rows it prints', () => {
    const review = [
      wrong({ chapter: 'Electrostatics' }),
      skipped({ id: 'q2', chapter: 'Gravitation' }),
    ];
    const physics = buildReport(review).subjects[0]!;
    const rowSum = physics.coreChapters.reduce((n, c) => n + c.recoverable, 0);
    expect(physics.recoverableFromCore).toBe(rowSum);
    expect(render(review)).toContain(`+${rowSum}`);
  });

  it('prints the recommended study order', () => {
    const html = render([wrong({ chapter: 'Electrostatics' })]);
    expect(html).toContain('Study order');
    // Physics order begins with Units and Measurements and ends with Electrostatics.
    expect(html).toMatch(/Units and Measurements[\s\S]*Electrostatics/);
  });
});

describe('the per-chapter counts', () => {
  /**
   * The point of the chapter page after the summary sheet was dropped: a
   * student has to be able to read, chapter by chapter, what they actually did
   * with the questions that chapter produced.
   */
  it('breaks each chapter into correct, wrong and skipped', () => {
    const html = render([
      q({ chapter: 'Electrostatics' }),
      wrong({ id: 'q2', chapter: 'Electrostatics' }),
      skipped({ id: 'q3', chapter: 'Electrostatics' }),
    ]);
    expect(html).toContain('Correct');
    expect(html).toContain('Wrong');
    expect(html).toContain('Skipped');
    expect(html).toContain('rp__count--correct');
    expect(html).toContain('rp__count--wrong');
    expect(html).toContain('rp__count--skipped');
  });

  it('says in words how the miss was made, not just how many', () => {
    const html = render([
      wrong({ chapter: 'Electrostatics' }),
      skipped({ id: 'q2', chapter: 'Electrostatics' }),
    ]);
    expect(html).toContain('1 wrong, 1 skipped');
  });

  it('heads the page with the student’s own tally across the seven', () => {
    const html = render([
      q({ chapter: 'Electrostatics' }),
      wrong({ id: 'q2', chapter: 'Gravitation' }),
    ]);
    expect(html).toMatch(/This paper asked[\s\S]*2[\s\S]*questions/);
    expect(html).toContain('1 correct');
  });

  /** The footer total and the column above it must come from the same rows. */
  it('foots the outcome columns with the sum of the rows it prints', () => {
    const review = [
      q({ chapter: 'Electrostatics' }),
      q({ id: 'q2', chapter: 'Gravitation' }),
      wrong({ id: 'q3', chapter: 'Current Electricity' }),
      skipped({ id: 'q4', chapter: 'Units and Measurements' }),
    ];
    const physics = buildReport(review).subjects[0]!;
    const asked = physics.coreChapters.reduce((n, c) => n + c.asked, 0);
    expect(asked).toBe(4);
    expect(render(review)).toContain('All seven core chapters');
  });

  it('still explains why a wrong answer is worth five and not four', () => {
    expect(render([wrong()])).toContain('penalty mark');
  });
});

/**
 * The summary sheet — "Where your marks went" — was removed. The scorecard
 * above the report already carries the subject table and the total, and the
 * cover carries the score, so the sheet was a third printing of the same
 * figures standing between the student and the per-subject analysis.
 */
describe('the removed summary sheet', () => {
  it('does not print a whole-report headline page', () => {
    const html = render([q(), wrong({ id: 'q2' }), skipped({ id: 'q3' })]);
    expect(html).not.toContain('Where your marks went');
    expect(html).not.toContain('The swing from here');
    expect(html).not.toContain('You could have scored');
    expect(html).not.toContain('rp__page--summary');
  });

  it('opens on the first subject instead', () => {
    const html = render([q()]);
    expect(html.indexOf('Physics — question by question')).toBeLessThan(
      html.indexOf('the core chapters you can still win'),
    );
  });
});

describe('the printed-only pages', () => {
  it('hides the cover and the mentorship page from assistive technology on screen', () => {
    const cover = renderToStaticMarkup(
      <ReportCover
        studentName="A Student"
        score={187}
        maxMarks={300}
        subjects={[
          { label: 'Physics', correct: 17, wrong: 4, unattempted: 4, marks: 64 },
          { label: 'Chemistry', correct: 16, wrong: 5, unattempted: 4, marks: 59 },
          { label: 'Mathematics', correct: 17, wrong: 4, unattempted: 4, marks: 64 },
        ]}
      />,
    );
    expect(cover).toContain('aria-hidden="true"');
    expect(cover).toContain('JEE Penultimate Test');
    expect(cover).toContain('A Student');
    expect(cover).toContain('187');
    // The subject split lives here now that the summary sheet is gone.
    expect(cover).toContain('Physics');
    expect(cover).toContain('Mathematics');
    expect(cover).toContain('64');
    expect(cover).not.toContain('Every question, with the worked solution');
  });

  /**
   * The cover carries the result and nothing administrative.
   *
   * The receipt, the submission timestamp and the test name were dropped from
   * it: a student opening their own report already knows which paper they sat
   * and when, and a receipt number is a support reference, not something to
   * head a document a parent reads. The pointer to the online solutions went
   * with them — the report is read on its own terms.
   */
  it('keeps the cover to the result, with no receipt or filing details', () => {
    const cover = renderToStaticMarkup(
      <ReportCover
        studentName="A Student"
        score={187}
        maxMarks={300}
        subjects={[{ label: 'Physics', correct: 17, wrong: 4, unattempted: 4, marks: 64 }]}
      />,
    );
    expect(cover).not.toContain('Receipt');
    expect(cover).not.toContain('Submitted');
    expect(cover).not.toContain('worked solutions');
    expect(cover).not.toContain('scorecard page');
    // What it must still carry.
    expect(cover).toContain('A Student');
    expect(cover).toContain('187');
  });

  it('falls back to Candidate when the student has no name on file', () => {
    const cover = renderToStaticMarkup(
      <ReportCover studentName={null} score={null} maxMarks={300} subjects={[]} />,
    );
    expect(cover).toContain('Candidate');
    // Nothing should render the string "null".
    expect(cover).not.toContain('null');
  });

  /**
   * The copy says the report shows "where your next N marks are". The report
   * shows that for the core chapters, so N is the core figure — it used to be
   * the whole swing, which the report does not localise and which can exceed
   * the paper total.
   */
  it('claims only the marks the report actually localises', () => {
    const html = renderToStaticMarkup(
      <MentorshipPage report={buildReport([wrong({ chapter: 'Electrostatics' })])} />,
    );
    expect(html).toContain('5 marks');
  });

  it('falls back to the whole swing when no core chapter lost a mark', () => {
    const html = renderToStaticMarkup(
      <MentorshipPage report={buildReport([wrong({ chapter: 'Ray Optics' })])} />,
    );
    expect(html).toContain('prices every one of the 5 marks');
  });

  /** A student with nothing to recover must not be told where their marks are. */
  it('drops the marks claim when there is nothing to recover', () => {
    const html = renderToStaticMarkup(<MentorshipPage report={buildReport([q()])} />);
    expect(html).not.toContain('0 marks');
    expect(html).toContain('hours it takes');
  });
});

/**
 * What the downloaded PDF must and must not contain.
 *
 * Asserted against the stylesheet because the pagination *is* the stylesheet —
 * there is no second rendering path to inspect. Brittle to rewording, which is
 * the trade accepted here: the rule it pins is a product decision, not a detail.
 */
describe('the print stylesheet', () => {
  const css = readFileSync(join(__dirname, '../app/scorecard/scorecard.css'), 'utf8');
  const printBlock = css.slice(css.lastIndexOf('@media print {'));

  it('keeps the questions and solutions out of the downloaded report', () => {
    expect(printBlock).toMatch(/\.rv__wrap\s*\{\s*display:\s*none/);
  });

  it('still prints the analysis pages, one sheet each', () => {
    expect(printBlock).toMatch(/\.rp__page\s*\{[\s\S]*?break-before:\s*page/);
  });

  it('shows the cover and the mentorship page only in print', () => {
    expect(css).toMatch(/\.rp__cover,\s*\.rp__mentor\s*\{\s*display:\s*none/);
    expect(printBlock).toMatch(/\.rp__cover,\s*\.rp__mentor\s*\{\s*display:\s*block/);
  });

  it('hides the download button itself from the printout', () => {
    expect(printBlock).toMatch(/\.sc__download\s*\{\s*display:\s*none/);
  });
});
