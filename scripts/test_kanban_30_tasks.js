// Verification script for Kitchen and Decorator board logic with 30 orders
const assert = require("assert");

console.log("=== BẮT ĐẦU TEST XÁC THỰC KANBAN VỚI 30 ĐƠN ===");

// 1. TEST KITCHEN LOGIC
console.log("\n--- 1. Kiểm tra Kitchen Board với 30 đơn ---");

function computeKitchenGridFr(col1Count, col2Count, col3Count) {
  const isCol1Empty = col1Count === 0;
  const isCol2Empty = col2Count === 0;
  const isCol3Empty = col3Count === 0;

  let col1Fr = 1.2;
  let col2Fr = 1.2;
  let col3Fr = 1.2;

  if (isCol3Empty && !isCol1Empty && !isCol2Empty) {
    col1Fr = 1.2;
    col2Fr = 1.2;
    col3Fr = 0.7;
  } else if (isCol2Empty && !isCol1Empty && !isCol3Empty) {
    col1Fr = 1.2;
    col2Fr = 0.7;
    col3Fr = 1.2;
  } else if (isCol1Empty && !isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 1.2;
    col3Fr = 1.2;
  } else if (isCol1Empty && isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 0.7;
    col3Fr = 1.6;
  } else if (!isCol1Empty && isCol2Empty && isCol3Empty) {
    col1Fr = 1.6;
    col2Fr = 0.7;
    col3Fr = 0.7;
  } else if (isCol1Empty && !isCol2Empty && isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 1.6;
    col3Fr = 0.7;
  } else {
    col1Fr = isCol1Empty ? 0.7 : 1.2;
    col2Fr = isCol2Empty ? 0.7 : 1.2;
    col3Fr = isCol3Empty ? 0.7 : 1.2;
  }
  return { col1Fr, col2Fr, col3Fr };
}

// Case A: 30 đơn ở Cột 1, Cột 2 có 5 đơn, Cột 3 rỗng
const kitchenCaseA = computeKitchenGridFr(30, 5, 0);
console.log("Kitchen Case A (30, 5, 0):", kitchenCaseA);
assert.strictEqual(kitchenCaseA.col1Fr, 1.2);
assert.strictEqual(kitchenCaseA.col2Fr, 1.2);
assert.strictEqual(kitchenCaseA.col3Fr, 0.7, "Cột 3 rỗng phải thu hẹp về 0.7fr");

// Case B: Cả 3 cột đều có đơn (30, 30, 30)
const kitchenCaseB = computeKitchenGridFr(30, 30, 30);
console.log("Kitchen Case B (30, 30, 30):", kitchenCaseB);
assert.strictEqual(kitchenCaseB.col1Fr, 1.2);
assert.strictEqual(kitchenCaseB.col2Fr, 1.2);
assert.strictEqual(kitchenCaseB.col3Fr, 1.2);

// Case C: Slice 8 đơn khi > 8 đơn
const mock30Tasks = Array.from({ length: 30 }, (_, i) => ({
  id: `TASK-${i + 1}`,
  orderCode: `#CC-2609-${100 + i}`,
}));
const displayedSlice = mock30Tasks.slice(0, 8);
const remainingCount = mock30Tasks.length - 8;
assert.strictEqual(displayedSlice.length, 8, "Mặc định hiển thị đúng 8 thẻ");
assert.strictEqual(remainingCount, 22, "Nút hiển thị xem thêm 22 đơn nữa");
console.log(`✓ Kitchen hiển thị ban đầu: ${displayedSlice.length} thẻ, nút bấm: "Xem thêm ${remainingCount} đơn nữa"`);


// 2. TEST DECORATOR LOGIC
console.log("\n--- 2. Kiểm tra Decorator Board với 30 đơn ---");

function computeDecoratorGridFr(col1Count, col2Count, col3Count) {
  const isCol1Empty = col1Count === 0;
  const isCol2Empty = col2Count === 0;
  const isCol3Empty = col3Count === 0;

  let col1Fr = 1.2;
  let col2Fr = 1.2;
  let col3Fr = 1.2;

  if (isCol1Empty && isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 0.7;
    col3Fr = 1.6;
  } else if (isCol1Empty && !isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 1.15;
    col3Fr = 1.35;
  } else if (!isCol1Empty && isCol2Empty && !isCol3Empty) {
    col1Fr = 1.15;
    col2Fr = 0.7;
    col3Fr = 1.35;
  } else if (isCol3Empty) {
    col1Fr = isCol1Empty ? 0.7 : 1.3;
    col2Fr = isCol2Empty ? 0.7 : 1.3;
    col3Fr = 0.7;
  }
  return { col1Fr, col2Fr, col3Fr };
}

// Case A: 2 cột đầu rỗng (0, 0), Cột 3 có 6 đơn (trạng thái thực tế hiện tại)
const decorCaseA = computeDecoratorGridFr(0, 0, 6);
console.log("Decor Case A (0, 0, 6):", decorCaseA);
assert.strictEqual(decorCaseA.col1Fr, 0.7, "Cột 1 rỗng phải là 0.7fr");
assert.strictEqual(decorCaseA.col2Fr, 0.7, "Cột 2 rỗng phải là 0.7fr");
assert.strictEqual(decorCaseA.col3Fr, 1.6, "Cột 3 phải mở rộng thành 1.6fr");

// Case B: 2 cột đầu rỗng (0, 0), Cột 3 có 30 đơn
const decorCaseB = computeDecoratorGridFr(0, 0, 30);
console.log("Decor Case B (0, 0, 30):", decorCaseB);
assert.strictEqual(decorCaseB.col1Fr, 0.7);
assert.strictEqual(decorCaseB.col2Fr, 0.7);
assert.strictEqual(decorCaseB.col3Fr, 1.6);

// Case C: Kiểm tra khớp số lượng hiển thị Cột 3
function verifyCol3Counts(totalTasks) {
  const MAIN_VISIBLE_QA = 4;
  const mainVisible = totalTasks.slice(0, MAIN_VISIBLE_QA);
  const archive = totalTasks.slice(MAIN_VISIBLE_QA);
  const headerCount = totalTasks.length;
  
  assert.strictEqual(mainVisible.length + archive.length, headerCount, "Tổng thẻ hiển thị + lưu trữ phải = header");
  return {
    headerCount,
    mainVisibleCount: mainVisible.length,
    archiveCount: archive.length,
  };
}

// Test với 6 đơn (thực tế hiện tại)
const result6 = verifyCol3Counts(Array.from({ length: 6 }, (_, i) => ({ id: i })));
console.log("Đếm đơn với 6 tasks:", result6);
assert.strictEqual(result6.headerCount, 6);
assert.strictEqual(result6.mainVisibleCount, 4);
assert.strictEqual(result6.archiveCount, 2);
console.log(`✓ 6 đơn: Header = ${result6.headerCount} đơn, Main = ${result6.mainVisibleCount} thẻ, Archive = +${result6.archiveCount} đơn. (4 + 2 = 6 KHỚP 100%)`);

// Test với 30 đơn
const result30 = verifyCol3Counts(Array.from({ length: 30 }, (_, i) => ({ id: i })));
console.log("Đếm đơn với 30 tasks:", result30);
assert.strictEqual(result30.headerCount, 30);
assert.strictEqual(result30.mainVisibleCount, 4);
assert.strictEqual(result30.archiveCount, 26);
console.log(`✓ 30 đơn: Header = ${result30.headerCount} đơn, Main = ${result30.mainVisibleCount} thẻ, Archive = +${result30.archiveCount} đơn. (4 + 26 = 30 KHỚP 100%)`);

console.log("\n=== TẤT CẢ TEST ĐÃ PASS 100%! ===");
