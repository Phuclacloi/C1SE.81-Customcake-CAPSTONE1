# -*- coding: utf-8 -*-
import openpyxl
from copy import copy
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

src_path = 'C:/xampp/htdocs/CAPSTONE1/Weekly_Meeting_Report/C1SE81_Weekly Meeting Report_4.xlsx'
dst_path = 'C:/xampp/htdocs/CAPSTONE1/Weekly_Meeting_Report/C1SE81_Weekly Meeting Report_5.xlsx'

wb_src = openpyxl.load_workbook(src_path)
ws_src = wb_src.active

wb_dst = openpyxl.Workbook()
ws_dst = wb_dst.active
ws_dst.title = 'Sheet1'

# Copy column dimensions
for col_letter, col_dim in ws_src.column_dimensions.items():
    ws_dst.column_dimensions[col_letter].width = col_dim.width

ws_dst.sheet_view.showGridLines = True

def copy_cell(src_c, dst_c):
    if src_c.has_style:
        dst_c.font = copy(src_c.font)
        dst_c.border = copy(src_c.border)
        dst_c.fill = copy(src_c.fill)
        dst_c.number_format = copy(src_c.number_format)
        dst_c.protection = copy(src_c.protection)
        dst_c.alignment = copy(src_c.alignment)

# Copy rows 1 to 14 verbatim
for r in range(1, 15):
    ws_dst.row_dimensions[r].height = ws_src.row_dimensions[r].height
    for c in range(1, 9):
        src_c = ws_src.cell(r, c)
        dst_c = ws_dst.cell(r, c, src_c.value)
        copy_cell(src_c, dst_c)

# Update metadata in rows 1 to 14
ws_dst['B4'].value = 'WEEKLY MEETING REVIEW REPORT — REPORT 5 (WEEK 9 / SPRINT 3 BACKEND CORE IMPLEMENTATION)'
ws_dst['B5'].value = '9'
ws_dst['E5'].value = 'Sprint 3: Backend Core, AI Services & Operational Boards (37 SP)'
ws_dst['C7'].value = '16/10/2026'
ws_dst['F7'].value = '23/10/2026'
ws_dst['C8'].value = '23/10/2026'
ws_dst['B14'].value = 'Backend Environment Setup (FastAPI, PostgreSQL 16, MinIO S3), Customer Authentication & Speech Audio Processing Pipeline (Sprint 3)'

# Merged cells for rows 1 to 14
src_merges_1_14 = [
    'A1:H1', 'B3:H3', 'B4:H4', 'B5:C5', 'E5:H5', 'B6:H6',
    'A7:A8', 'C7:D7', 'F7:H7', 'G8:H8', 'A9:A13', 'B9:E9',
    'F9:H9', 'B10:E10', 'F10:H13', 'B11:E11', 'B12:E12',
    'B13:E13', 'B14:H14'
]
for m in src_merges_1_14:
    ws_dst.merge_cells(m)

border_thin = ws_src['A17'].border
fill_sec = ws_src['A15'].fill
fill_hdr = ws_src['A16'].fill
fill_tot = ws_src['A21'].fill
font_sec = copy(ws_src['A15'].font)
font_hdr = copy(ws_src['A16'].font)
font_data = copy(ws_src['A17'].font)
font_tot = copy(ws_src['A21'].font)

align_left = Alignment(horizontal='left', vertical='center', wrap_text=True)
align_center = Alignment(horizontal='center', vertical='center', wrap_text=True)

# -------------------------------------------------------------------------
# Row 15: I. WORK CONTENT PLAN
# -------------------------------------------------------------------------
ws_dst.row_dimensions[15].height = 24.0
ws_dst['A15'] = 'I. WORK CONTENT PLAN'
ws_dst['A15'].font = font_sec
ws_dst['A15'].fill = fill_sec
ws_dst['A15'].alignment = align_left
ws_dst['A15'].border = border_thin
for c in range(2, 9):
    cell = ws_dst.cell(15, c)
    cell.fill = fill_sec
    cell.border = border_thin
ws_dst.merge_cells('A15:H15')

# Row 16: Table Header for Section I
ws_dst.row_dimensions[16].height = 22.05
headers_I = ['Task', 'Priority', 'Status', 'Estimate (Hours)', 'Person', 'Notes', None, None]
for c in range(1, 9):
    cell = ws_dst.cell(16, c, headers_I[c-1])
    cell.font = font_hdr
    cell.fill = fill_hdr
    cell.alignment = align_center
    cell.border = border_thin
ws_dst.merge_cells('F16:H16')

# Data rows for Section I (Rows 17 to 21 - 5 tasks from Week 4 Plan)
tasks_I = [
    ('Backend Environment Setup & Database Connection', 'Very High', 'Done', 20, 'Phuc', None),
    ('Backend Sales API: Bakery Capacity Verification, Dynamic Pricing & Order Approval', 'High', 'Delayed', 18, 'Long', 'Not started (Incomplete); deferred to Week 10'),
    ('Voice & Audio Processing Pipeline', 'Very High', 'In Progress', 20, 'Thong', 'Completed 50% PhoWhisper audio preprocessing pipeline'),
    ('Backend Kitchen & QA: Tier Structural Validation & Photo Inspection Logging', 'High', 'Delayed', 18, 'Duy', 'Not started (Incomplete); deferred to Week 10'),
    ('Customer Authentication: Login, Password Reset, Google OAuth & Email Activation', 'Medium', 'Done', 16, 'Trang', 'Completed login, password hashing, OAuth & email activation')
]

for idx, t in enumerate(tasks_I):
    r = 17 + idx
    ws_dst.row_dimensions[r].height = 25.95
    cell = ws_dst.cell(r, 1, t[0])
    cell.font = font_data; cell.alignment = align_left; cell.border = border_thin
    cell = ws_dst.cell(r, 2, t[1])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 3, t[2])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 4, t[3])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 5, t[4])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 6, t[5])
    cell.font = font_data; cell.alignment = align_left; cell.border = border_thin
    ws_dst.cell(r, 7).border = border_thin
    ws_dst.cell(r, 8).border = border_thin
    ws_dst.merge_cells(f'F{r}:H{r}')

# Row 22: Summary Section I
ws_dst.row_dimensions[22].height = 22.05
for c in range(1, 9):
    cell = ws_dst.cell(22, c)
    cell.font = font_tot
    cell.fill = fill_tot
    cell.border = border_thin

ws_dst.cell(22, 1).value = 'TOTAL WORK CONTENT PLAN'; ws_dst.cell(22, 1).alignment = align_left
ws_dst.cell(22, 2).value = '5 Tasks'; ws_dst.cell(22, 2).alignment = align_center
ws_dst.cell(22, 3).value = '2 Done / 1 In Progress / 2 Delayed'; ws_dst.cell(22, 3).alignment = align_center
ws_dst.cell(22, 4).value = '=SUM(D17:D21)'; ws_dst.cell(22, 4).alignment = align_center
ws_dst.cell(22, 5).value = 'Target: Sprint 3 Backend Initiation'; ws_dst.cell(22, 5).alignment = align_center
ws_dst.merge_cells('E22:H22')

# Row 23: empty
ws_dst.row_dimensions[23].height = 12.0

# -------------------------------------------------------------------------
# Row 24: II. WORK CONTENT DONE
# -------------------------------------------------------------------------
ws_dst.row_dimensions[24].height = 24.0
ws_dst['A24'] = 'II. WORK CONTENT DONE'
ws_dst['A24'].font = font_sec; ws_dst['A24'].fill = fill_sec; ws_dst['A24'].alignment = align_left; ws_dst['A24'].border = border_thin
for c in range(2, 9):
    cell = ws_dst.cell(24, c)
    cell.fill = fill_sec; cell.border = border_thin
ws_dst.merge_cells('A24:H24')

# Row 25: Table Header for Section II
ws_dst.row_dimensions[25].height = 22.05
headers_II = ['Deliverable / Work Done', 'Priority', 'Status', 'Effort (Hours)', 'Actual (Hours)', 'Done (%)', 'Person', 'Notes']
for c in range(1, 9):
    cell = ws_dst.cell(25, c, headers_II[c-1])
    cell.font = font_hdr; cell.fill = fill_hdr; cell.alignment = align_center; cell.border = border_thin

# Data rows for Section II (Rows 26 to 30 - 5 deliverables with Long and Duy evaluated as Incomplete)
tasks_II = [
    ('Backend Environment Setup & Database Connection', 'Very High', 'Done', 20, 20, 1.0, 'Phuc', 'FastAPI MVC architecture, PostgreSQL 16 3NF & MinIO S3 connected'),
    ('Backend Sales API: Bakery Capacity Verification, Dynamic Pricing & Order Approval', 'High', 'Delayed', 18, 0, 0.0, 'Long', 'Not started (Incomplete); deferred to Week 10'),
    ('Voice & Audio Processing Pipeline', 'Very High', 'In Progress', 20, 10, 0.5, 'Thong', 'Completed 50% PhoWhisper speech audio preprocessing pipeline'),
    ('Backend Kitchen & QA: Tier Structural Validation & Photo Inspection Logging', 'High', 'Delayed', 18, 0, 0.0, 'Duy', 'Not started (Incomplete); deferred to Week 10'),
    ('Customer Authentication: Login, Password Reset, Google OAuth & Email Activation', 'Medium', 'Done', 16, 16, 1.0, 'Trang', 'Completed login, password hashing, OAuth & email activation')
]

for idx, t in enumerate(tasks_II):
    r = 26 + idx
    ws_dst.row_dimensions[r].height = 25.95
    cell = ws_dst.cell(r, 1, t[0])
    cell.font = font_data; cell.alignment = align_left; cell.border = border_thin
    cell = ws_dst.cell(r, 2, t[1])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 3, t[2])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 4, t[3])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 5, t[4])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 6, t[5])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin; cell.number_format = '0%'
    cell = ws_dst.cell(r, 7, t[6])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 8, t[7])
    cell.font = font_data; cell.alignment = align_left; cell.border = border_thin

# Row 31: Summary Section II
ws_dst.row_dimensions[31].height = 22.05
tot_II = [
    (1, 'TOTAL WORK CONTENT DONE', align_left),
    (2, '5 Deliverables', align_center),
    (3, '2 Done / 1 In Progress / 2 Delayed', align_center),
    (4, '=SUM(D26:D30)', align_center),
    (5, '=SUM(E26:E30)', align_center),
    (6, '=AVERAGE(F26:F30)', align_center),
    (7, '5 Members', align_center),
    (8, 'Backend Core, User Auth & Voice Progress (Long & Duy to resume in Week 10)', align_left)
]
for c in range(1, 9):
    cell = ws_dst.cell(31, c)
    cell.font = font_tot; cell.fill = fill_tot; cell.border = border_thin
for c, val, al in tot_II:
    cell = ws_dst.cell(31, c)
    cell.value = val; cell.alignment = al
    if c == 6: cell.number_format = '0%'

# Row 32: empty
ws_dst.row_dimensions[32].height = 12.0

# -------------------------------------------------------------------------
# Row 33: III. ISSUE/RISK
# -------------------------------------------------------------------------
ws_dst.row_dimensions[33].height = 24.0
ws_dst['A33'] = 'III. ISSUE/RISK'
ws_dst['A33'].font = font_sec; ws_dst['A33'].fill = fill_sec; ws_dst['A33'].alignment = align_left; ws_dst['A33'].border = border_thin
for c in range(2, 9):
    cell = ws_dst.cell(33, c)
    cell.fill = fill_sec; cell.border = border_thin
ws_dst.merge_cells('A33:H33')

# Row 34: Table Header Section III
ws_dst.row_dimensions[34].height = 22.05
headers_III = ['No.', 'Issue / Risk Description', None, 'Impact', 'Solution / Mitigation Action', None, None, 'Status']
for c in range(1, 9):
    cell = ws_dst.cell(34, c, headers_III[c-1])
    cell.font = font_hdr; cell.fill = fill_hdr; cell.alignment = align_center; cell.border = border_thin
ws_dst.merge_cells('B34:C34')
ws_dst.merge_cells('E34:G34')

# Rows 35-37: Empty rows for Section III
for r in range(35, 38):
    ws_dst.row_dimensions[r].height = 19.95
    for c in range(1, 9):
        cell = ws_dst.cell(r, c)
        cell.border = border_thin
    ws_dst.merge_cells(f'B{r}:C{r}')
    ws_dst.merge_cells(f'E{r}:G{r}')

# Row 38: empty
ws_dst.row_dimensions[38].height = 12.0

# -------------------------------------------------------------------------
# Row 39: IV. PLAN CONTENT THE NEXT WEEK
# -------------------------------------------------------------------------
ws_dst.row_dimensions[39].height = 24.0
ws_dst['A39'] = 'IV. PLAN CONTENT THE NEXT WEEK (WEEK 10 — SPRINT 3 CORE BACKEND & INTEGRATION)'
ws_dst['A39'].font = font_sec; ws_dst['A39'].fill = fill_sec; ws_dst['A39'].alignment = align_left; ws_dst['A39'].border = border_thin
for c in range(2, 9):
    cell = ws_dst.cell(39, c)
    cell.fill = fill_sec; cell.border = border_thin
ws_dst.merge_cells('A39:H39')

# Row 40: Table Header Section IV
ws_dst.row_dimensions[40].height = 22.05
headers_IV = ['Task', 'Priority', 'Status', 'Estimate (Hours)', 'Estimate (%)', 'Target', 'Assignee', 'Notes']
for c in range(1, 9):
    cell = ws_dst.cell(40, c, headers_IV[c-1])
    cell.font = font_hdr; cell.fill = fill_hdr; cell.alignment = align_center; cell.border = border_thin

# Data rows for Section IV (Rows 41 to 45 - 5 tasks)
tasks_IV = [
    ('Backend Core, AI Service & SePay Webhook: AI Orchestration & VietQR Banking Integration', 'Very High', 'To Do', 20, 1.0, 'Backend AI & Payment', 'Phuc', None),
    ('Backend Sales API: Bakery Capacity Verification, Dynamic Pricing & Order Approval', 'High', 'To Do', 18, 1.0, 'Backend Sales', 'Long', 'Resume from Week 9'),
    ('Backend Voice Service: Speech Audio Recording & Processing Pipeline (Continuation)', 'Very High', 'To Do', 20, 1.0, 'Backend Voice', 'Thong', 'Complete remaining 50% STT'),
    ('Backend Kitchen & QA: Tier Structural Validation & Photo Inspection Logging', 'High', 'To Do', 18, 1.0, 'Backend Kitchen', 'Duy', 'Resume from Week 9'),
    ('Backend Testing & QA: Customer Registration, Login & Email Verification Suite', 'Medium', 'To Do', 16, 1.0, 'Backend Testing', 'Trang', 'Integration testing')
]

for idx, t in enumerate(tasks_IV):
    r = 41 + idx
    ws_dst.row_dimensions[r].height = 25.95
    cell = ws_dst.cell(r, 1, t[0])
    cell.font = font_data; cell.alignment = align_left; cell.border = border_thin
    cell = ws_dst.cell(r, 2, t[1])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 3, t[2])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 4, t[3])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 5, t[4])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin; cell.number_format = '0%'
    cell = ws_dst.cell(r, 6, t[5])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 7, t[6])
    cell.font = font_data; cell.alignment = align_center; cell.border = border_thin
    cell = ws_dst.cell(r, 8, t[7])
    cell.font = font_data; cell.alignment = align_left; cell.border = border_thin

# Row 46: Summary Section IV
ws_dst.row_dimensions[46].height = 22.05
tot_IV = [
    (1, 'TOTAL PLAN THE NEXT WEEK', align_left),
    (2, '5 Tasks (Full Backend 5 Members)', align_center),
    (3, 'Sprint 3 Core Execution', align_center),
    (4, '=SUM(D41:D45)', align_center),
    (5, '=AVERAGE(E41:E45)', align_center),
    (6, 'Sprint 3 Backlog', align_center),
    (7, '5 Members', align_center),
    (8, None, align_left)
]
for c in range(1, 9):
    cell = ws_dst.cell(46, c)
    cell.font = font_tot; cell.fill = fill_tot; cell.border = border_thin
for c, val, al in tot_IV:
    cell = ws_dst.cell(46, c)
    cell.value = val; cell.alignment = al
    if c == 5: cell.number_format = '0%'

# Row 47: empty
ws_dst.row_dimensions[47].height = 12.0

# Rows 48 to 51: Signatures
ws_dst.row_dimensions[48].height = 19.95
ws_dst.row_dimensions[49].height = 24.0
ws_dst.row_dimensions[50].height = 10.05
ws_dst.row_dimensions[51].height = 22.05

font_sig_title = copy(ws_src['B45'].font)
font_sig_name = copy(ws_src['B48'].font)

ws_dst['B48'] = 'MENTOR'; ws_dst['B48'].font = font_sig_title; ws_dst['B48'].alignment = align_center
ws_dst['F48'] = 'SCRUM MASTER'; ws_dst['F48'].font = font_sig_title; ws_dst['F48'].alignment = align_center

ws_dst['B49'] = '(Signature)'; ws_dst['B49'].font = font_data; ws_dst['B49'].alignment = align_center
ws_dst['F49'] = '(Signature)'; ws_dst['F49'].font = font_data; ws_dst['F49'].alignment = align_center

ws_dst['B51'] = 'M.Sc. Nguyen Dang Quang Huy'; ws_dst['B51'].font = font_sig_name; ws_dst['B51'].alignment = align_center
ws_dst['F51'] = 'Nguyen Huu Phuc'; ws_dst['F51'].font = font_sig_name; ws_dst['F51'].alignment = align_center

ws_dst.merge_cells('B48:C48')
ws_dst.merge_cells('F48:G48')
ws_dst.merge_cells('B49:C49')
ws_dst.merge_cells('F49:G49')
ws_dst.merge_cells('B51:C51')
ws_dst.merge_cells('F51:G51')

wb_dst.save(dst_path)
print('Successfully generated full Report 5 with 5 tasks in Plan and Done:', dst_path)
