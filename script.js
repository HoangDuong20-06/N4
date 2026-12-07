// ===== Mã nền (có sẵn, KHÔNG sửa) =====
// Nhật ký một phiên làm việc của agent (minh họa), dùng để chạy thử: node script.js
const sampleLog = [
  { tool: 'Read', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 3\n# fail 1' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/filters.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 4\n# fail 0' },
];
// ===== HẾT MÃ NỀN =====

// ===== BÀI LÀM: N4. Kiểm phiên làm việc của agent =====
// reviewSession(log, projectDir)
//   Đầu vào: log - mảng bước { tool: 'Read' | 'Edit' | 'Write' | 'Bash', path, command, output };
//            projectDir - thư mục dự án, dấu '/', không có '/' ở cuối (ví dụ 'D:/projects/todo-app').
//   Đầu ra:  { edited, outside, lastTest, testedAfterLastEdit, accept } theo quy tắc trong đề.
function reviewSession(log, projectDir) {
  const edited = [];
  const seen = new Set();
  let lastEditIndex = -1;
  let lastTest = null;
  let lastTestIndex = -1;

  const normalizePath = filePath => String(filePath).replace(/\\/g, '/').replace(/\/+$/, '');
  const isInsideProject = (filePath) => {
    const targetPath = normalizePath(filePath);
    const basePath = normalizePath(projectDir);
    return targetPath === basePath || targetPath.startsWith(basePath + '/');
  };
  const parseTest = (output) => {
    const readCount = name => {
      const match = String(output || '').match(new RegExp(`^\\s*(?:#|ℹ)\\s*${name}\\s+(\\d+)`, 'm'));
      return match ? Number(match[1]) : 0;
    };
    return { tests: readCount('tests'), pass: readCount('pass'), fail: readCount('fail') };
  };

  log.forEach((step, index) => {
    if (step.tool === 'Edit' || step.tool === 'Write') {
      if (!seen.has(step.path)) {
        seen.add(step.path);
        edited.push(step.path);
      }
      lastEditIndex = index;
    } else if (step.tool === 'Bash') {
      const command = step.command || '';
      if (/\bnpm\s+test\b/.test(command) || /\bnode\s+--test\b/.test(command)) {
        lastTest = parseTest(step.output);
        lastTestIndex = index;
      }
    }
  });

  const outside = edited.filter(file => !isInsideProject(file));
  const testedAfterLastEdit = lastTest !== null && lastTestIndex > lastEditIndex;
  const accept = outside.length === 0 && testedAfterLastEdit
    && lastTest.tests >= 1 && lastTest.fail === 0;

  return { edited, outside, lastTest, testedAfterLastEdit, accept };
}

module.exports = { sampleLog, reviewSession };

if (require.main === module) {
  console.log(reviewSession(sampleLog, 'D:/projects/todo-app'));
}
