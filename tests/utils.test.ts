import {describe,it,expect}from'vitest';import {commitMessage,languageExtensions,safePath,slugify,solutionPath}from'../src/shared/utils';import {normalizeLanguageName}from'../src/shared/readme-theme';import {isMessage,defaults,type Submission}from'../src/shared/types';const s:Submission={title:'Two Sum',slug:'two-sum',id:'1',url:'https://leetcode.com/problems/two-sum/',difficulty:'Easy',language:'Python3',code:'x',timestamp:1700000000000};describe('generation',()=>{it('maps languages',()=>expect(languageExtensions.python3).toBe('.py'));it('normalizes slugs',()=>expect(slugify(' Two Sum! ')).toBe('two-sum'));it('makes safe paths',()=>expect(solutionPath(s,defaults)).toBe('LeetCode/0001-two-sum/0001-two-sum.py'));it('rejects traversal',()=>expect(()=>safePath('../secrets')).toThrow());it('templates commits',()=>expect(commitMessage('feat: solve {problem} in {language}',s)).toBe('feat: solve Two Sum in Python3'));it('validates messages',()=>expect(isMessage({type:'SUBMISSION_ACCEPTED',submission:s})).toBe(true))});
describe('commitMessage',()=>{
  it('formats default messages for all four supported platforms',()=>{
    expect(commitMessage(defaults.commitTemplate,{...s,platform:'leetcode',title:'1. Two Sum'})).toBe('feat(leetcode): add 1. Two Sum solution');
    expect(commitMessage(defaults.commitTemplate,{...s,platform:'geeksforgeeks',title:'Missing Number'})).toBe('feat(geeksforgeeks): add Missing Number solution');
    expect(commitMessage(defaults.commitTemplate,{...s,platform:'codechef',title:'START01'})).toBe('feat(codechef): add START01 solution');
    expect(commitMessage(defaults.commitTemplate,{...s,platform:'hackerrank',title:'Arrays - DS'})).toBe('feat(hackerrank): add Arrays - DS solution');
  });
  it('preserves custom user templates',()=>{
    expect(commitMessage('solve({platform}): {problem} [{language}]',{...s,platform:'leetcode',title:'Two Sum',language:'TypeScript'})).toBe('solve(leetcode): Two Sum [TypeScript]');
  });
  it('handles missing metadata, duplicate IDs, whitespace, and long titles',()=>{
    expect(commitMessage(defaults.commitTemplate,{...s,title:'',language:'',platform:undefined})).toBe('feat: add coding solution');
    expect(commitMessage(defaults.commitTemplate,{...s,title:'',platform:'leetcode'})).toBe('feat(leetcode): add solution');
    expect(commitMessage(defaults.commitTemplate,{...s,title:'Two Sum',platform:undefined})).toBe('feat: add Two Sum solution');
    expect(commitMessage(defaults.commitTemplate,{...s,platform:'leetcode',title:'1. 1.  Two\nSum  '})).toBe('feat(leetcode): add 1. Two Sum solution');
    const longMsg=commitMessage(defaults.commitTemplate,{...s,title:'A'.repeat(150)});
    expect(longMsg.length).toBeLessThanOrEqual(100);
    expect(longMsg.endsWith('...')).toBe(true);
  });
});
describe('languageExtensions',()=>{
  it('maps verified platform aliases and preserves language distinctions',()=>{
    expect(languageExtensions.python2).toBe('.py');
    expect(languageExtensions.pypy3).toBe('.py');
    expect(languageExtensions.gnuc).toBe('.c');
    expect(languageExtensions.c11).toBe('.c');
    expect(languageExtensions.c17).toBe('.c');
    expect(languageExtensions['gnuc++']).toBe('.cpp');
    expect(languageExtensions['c++14']).toBe('.cpp');
    expect(languageExtensions['c++20']).toBe('.cpp');
    expect(languageExtensions.c).not.toBe(languageExtensions['c++']);
    expect(languageExtensions['c++']).not.toBe(languageExtensions['c#']);
    expect(languageExtensions.java).toBe('.java');
    expect(languageExtensions.nodejs).toBe('.js');
    expect(languageExtensions.typescript).toBe('.ts');
    expect(languageExtensions.java).not.toBe(languageExtensions.javascript);
    expect(languageExtensions.javascript).not.toBe(languageExtensions.typescript);
    expect(languageExtensions.golang).toBe('.go');
    expect(languageExtensions.mysql).toBe('.sql');
    expect(languageExtensions.postgresql).toBe('.sql');
    expect(languageExtensions.bash).toBe('.sh');
    expect(languageExtensions['microsoftsqlserver']).toBe('.sql');
    expect(languageExtensions['t-sql']).toBe('.sql');
    expect(languageExtensions.cpp17).toBe('.cpp');
    expect(languageExtensions['java 17']).toBe('.java');
  });
  it('agrees between solutionPath extensions and normalizeLanguageName for spaced/suffixed labels',()=>{
    const cases:Array<[string,string,string]>=[
      ['Python 3','.py','Python'],
      ['PyPy 3','.py','Python'],
      ['GNU C++17','.cpp','C++'],
      ['GNU C++20','.cpp','C++'],
      ['Java 17','.java','Java'],
      ['JavaScript (Node.js)','.js','JavaScript'],
      ['C Sharp','.cs','C#'],
      ['MS SQL Server','.sql','SQL'],
      ['PostgreSQL','.sql','SQL'],
    ];
    for(const [raw,ext,canonical] of cases){
      expect(solutionPath({...s,language:raw},defaults).endsWith(ext)).toBe(true);
      expect(normalizeLanguageName(raw)).toBe(canonical);
    }
  });
  it('handles SQL dialect submissions and preserves multiline query formatting',()=>{
    const query='-- Select duplicate emails\nSELECT email\nFROM Person\nGROUP BY email\nHAVING COUNT(*) > 1;\n';
    const sqlSub:Submission={
      ...s,
      platform:'leetcode',
      id:'182',
      title:'182. Duplicate Emails',
      slug:'duplicate-emails',
      language:'MySQL',
      code:query,
    };
    expect(solutionPath(sqlSub,defaults)).toBe('LeetCode/0182-duplicate-emails/0182-duplicate-emails.sql');
    expect(sqlSub.code).toBe(query);
    expect(normalizeLanguageName('MySQL')).toBe('SQL');
    expect(normalizeLanguageName('PostgreSQL')).toBe('SQL');
    expect(normalizeLanguageName('MS SQL Server')).toBe('SQL');
    expect(normalizeLanguageName('OracleSQL')).toBe('SQL');
    expect(normalizeLanguageName('SQLite3')).toBe('SQL');
    expect(solutionPath({...sqlSub,platform:'hackerrank',id:'revising-the-select-query',title:'Revising the Select Query',slug:'revising-the-select-query',language:'SQL'},defaults))
      .toBe('HackerRank/revising-the-select-query/revising-the-select-query.sql');
    expect(solutionPath({...sqlSub,platform:'geeksforgeeks',id:undefined,title:'Second Highest Salary',slug:'second-highest-salary',language:'SQL'},defaults))
      .toBe('GeeksforGeeks/second-highest-salary/second-highest-salary.sql');
    expect(solutionPath({...sqlSub,platform:'codechef',id:'SQL01',title:'SQL Practice',slug:'sql-practice',language:'SQL'},defaults))
      .toBe('CodeChef/sql01-sql-practice/sql01-sql-practice.sql');
  });
  it('creates deterministic safe paths for Unicode and reserved problem names',()=>{
    const unicode: Submission = {...s, id:'問題', slug:'問題', title:'背包 | DP / 测试'};
    const first = solutionPath(unicode, defaults);
    expect(first).toMatch(/^LeetCode\/id-[0-9a-f]{8}-problem-[0-9a-f]{8}\/id-[0-9a-f]{8}-problem-[0-9a-f]{8}\.py$/);
    expect(solutionPath({...unicode, title:'changed title'}, defaults)).toBe(first);
    expect(solutionPath({...s, id:'CON', slug:'CON', title:'CON'}, defaults)).not.toMatch(/\/con\/|\/con\./i);
  });
});
