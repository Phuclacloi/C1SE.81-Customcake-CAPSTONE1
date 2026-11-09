# -*- coding: utf-8 -*-
import openpyxl
from copy import copy
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

src_path = 'C:/xampp/htdocs/CAPSTONE1/Weekly_Meeting_Report/C1SE81_Weekly Meeting Report_5.xlsx'
dst_path = 'C:/xampp/htdocs/CAPSTONE1/Weekly_Meeting_Report/C1SE81_Weekly Meeting Report_6.xlsx'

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

# Update metadata in rows 1 to 14 for Report 6 (Week 10)
ws_dst['B4'].value = 'WEEKLY MEETING REVIEW REPORT — REPORT 6 (WEEK 10 / SPRINT 3 CORE BACKEND & INTEGRATION)'
ws_dst['B5'].value = '10'
ws_dst['E5'].value = 'Sprint 3: Backend Core, AI Services & Operational Boards (37 SP)'
ws_dst['C7'].value = '23/10/2026'
ws_dst['F7'].value = '30/10/2026'
ws_dst['C8'].value = '30/10/2026'
ws_dst['B14'].value = 'Core AI Microservice (Port 8001), SePay VietQR Banking Webhook, Speech Audio Preprocessing Pipeline & Integration Test Suite (Sprint 3)'

# Merged cells for rows 1 to 14
src_merges_1_14 = [
    'A1:H1', 'B3:H3', 'B4:H4', 'B5:C5', 'E5:H5', 'B6:H6',
    'A7:A8', 'C7:D7', 'F7:H7', 'G8:H8', 'A9:A13', 'B9:E9',
    'F9:H9', 'B10:E10', 'F10:H13', 'B11:E11', 'B12:E12',
    'B13:E13', 'B14:H14'
]
for m in src_merges_1_14:
    ws_dst.merge_cells(m)

# Template cell sources for styles
c_sec = ws_src['A15']
c_hdr = ws_src['A16']
c_data = ws_src['A17']
c_tot = ws_src['A22']

align_left = Alignment(horizontal='left', vertical='center', wrap_text=True)
align_center = Alignment(horizontal='center', vertical='center', wrap_text=True)

def apply_style(dst_cell, tpl_cell, align=None, num_format=None):
    dst_cell.font = copy(tpl_cell.font)
    dst_cell.border = copy(tpl_cell.border)
    dst_cell.fill = copy(tpl_cell.fill)
    if num_format is not None:
        dst_cell.number_format = num_format
    else:
        dst_cell.number_format = copy(tpl_cell.number_format)
    if align is not None:
        dst_cell.alignment = align
    else:
        dst_cell.alignment = copy(tpl_cell.alignment)

# -------------------------------------------------------------------------
# Row 15: I. WORK CONTENT PLAN
# -------------------------------------------------------------------------
ws_dst.row_dimensions[15].height = 24.0
ws_dst['A15'] = 'I. WORK CONTENT PLAN'
for c in range(1, 9):
    apply_style(ws_dst.cell(15, c), c_sec, align=align_left)
ws_dst.merge_cells('A15:H15')

# Row 16: Table Header for Section I
ws_dst.row_dimensions[16].height = 22.05
headers_I = ['Task', 'Priority', 'Status', 'Estimate (Hours)', 'Person', 'Notes', None, None]
for c in range(1, 9):
    cell = ws_dst.cell(16, c, headers_I[c-1])
    apply_style(cell, c_hdr, align=align_center)
ws_dst.merge_cells('F16:H16')

# Data rows for Section I (Week 10 Planned Tasks from Report 5 Plan)
tasks_I = [
    ('Backend Core, AI Service & SePay Webhook: AI Orchestration & VietQR Banking Integration', 'Very High', 'Done', 20, 'Phuc', 'Delivered AI Microservice (Port 8001), OKF Gate & VietQR SePay webhook'),
    ('Backend Sales API: Bakery Capacity Verification, Dynamic Pricing & Order Approval', 'High', 'Delayed', 18, 'Long', 'Not started (Incomplete); deferred to Week 11'),
    ('Voice & Audio Processing Pipeline: Speech Audio Recording & Processing', 'Very High', 'Done', 20, 'Thong', 'Completed 100% PhoWhisper speech audio preprocessing pipeline'),
    ('Backend Kitchen & QA: Tier Structural Validation & Photo Inspection Logging', 'High', 'Delayed', 18, 'Duy', 'Not started (Incomplete); deferred to Week 11'),
    ('Backend Testing & QA: Customer Registration, Login & Email Verification Suite', 'Medium', 'Done', 16, 'Trang', 'Completed 36-endpoint integration test suite; flagged Google OAuth defect')
]

for idx, t in enumerate(tasks_I):
    r = 17 + idx
    ws_dst.row_dimensions[r].height = 25.95
    # Col A: Task
    cell = ws_dst.cell(r, 1, t[0]); apply_style(cell, c_data, align=align_left)
    # Col B: Priority
    cell = ws_dst.cell(r, 2, t[1]); apply_style(cell, c_data, align=align_center)
    # Col C: Status
    cell = ws_dst.cell(r, 3, t[2]); apply_style(cell, c_data, align=align_center)
    # Col D: Estimate (Hours)
    cell = ws_dst.cell(r, 4, t[3]); apply_style(cell, c_data, align=align_center)
    # Col E: Person
    cell = ws_dst.cell(r, 5, t[4]); apply_style(cell, c_data, align=align_center)
    # Col F-H: Notes
    cell = ws_dst.cell(r, 6, t[5]); apply_style(cell, c_data, align=align_left)
    apply_style(ws_dst.cell(r, 7), c_data)
    apply_style(ws_dst.cell(r, 8), c_data)
    ws_dst.merge_cells(f'F{r}:H{r}')

# Row 22: Summary Section I
ws_dst.row_dimensions[22].height = 22.05
for c in range(1, 9):
    apply_style(ws_dst.cell(22, c), c_tot)

ws_dst.cell(22, 1).value = 'TOTAL WORK CONTENT PLAN'; ws_dst.cell(22, 1).alignment = align_left
ws_dst.cell(22, 2).value = '5 Tasks'; ws_dst.cell(22, 2).alignment = align_center
ws_dst.cell(22, 3).value = '3 Done / 2 Delayed'; ws_dst.cell(22, 3).alignment = align_center
ws_dst.cell(22, 4).value = '=SUM(D17:D21)'; ws_dst.cell(22, 4).alignment = align_center
ws_dst.cell(22, 5).value = 'Target: Sprint 3 Backend Core & Integration'; ws_dst.cell(22, 5).alignment = align_center
ws_dst.merge_cells('E22:H22')

# Row 23: empty
ws_dst.row_dimensions[23].height = 12.0

# -------------------------------------------------------------------------
# Row 24: II. WORK CONTENT DONE
# -------------------------------------------------------------------------
ws_dst.row_dimensions[24].height = 24.0
ws_dst['A24'] = 'II. WORK CONTENT DONE'
for c in range(1, 9):
    apply_style(ws_dst.cell(24, c), c_sec, align=align_left)
ws_dst.merge_cells('A24:H24')

# Row 25: Table Header for Section II
ws_dst.row_dimensions[25].height = 22.05
headers_II = ['Deliverable / Work Done', 'Priority', 'Status', 'Effort (Hours)', 'Actual (Hours)', 'Done (%)', 'Person', 'Notes']
for c in range(1, 9):
    cell = ws_dst.cell(25, c, headers_II[c-1])
    apply_style(cell, c_hdr, align=align_center)

# Data rows for Section II (Actual accomplishments in Week 10)
tasks_II = [
    ('Backend Core, AI Service & SePay Webhook: AI Orchestration & VietQR Banking Integration', 'Very High', 'Done', 20, 20, 1.0, 'Phuc', 'Completed 2 core services: AI Microservice (OKF Gate, Gemini Diffusion) and SePay VietQR webhook settlement'),
    ('Backend Sales API: Bakery Capacity Verification, Dynamic Pricing & Order Approval', 'High', 'Delayed', 18, 0, 0.0, 'Long', 'Not started (Incomplete); deferred to Week 11'),
    ('Voice & Audio Processing Pipeline: Speech Audio Recording & Preprocessing', 'Very High', 'Done', 20, 20, 1.0, 'Thong', 'Completed 100% PhoWhisper speech audio preprocessing pipeline & 16kHz mono transcoding'),
    ('Backend Kitchen & QA: Tier Structural Validation & Photo Inspection Logging', 'High', 'Delayed', 18, 0, 0.0, 'Duy', 'Not started (Incomplete); deferred to Week 11'),
    ('Backend Testing & QA: Comprehensive 36-Endpoint Integration & Test Cases', 'Medium', 'Done', 16, 16, 1.0, 'Trang', 'Completed test cases for 36 Swagger endpoints; tested email activation and flagged Google OAuth defect')
]

for idx, t in enumerate(tasks_II):
    r = 26 + idx
    ws_dst.row_dimensions[r].height = 25.95
    cell = ws_dst.cell(r, 1, t[0]); apply_style(cell, c_data, align=align_left)
    cell = ws_dst.cell(r, 2, t[1]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 3, t[2]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 4, t[3]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 5, t[4]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 6, t[5]); apply_style(cell, c_data, align=align_center, num_format='0%')
    cell = ws_dst.cell(r, 7, t[6]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 8, t[7]); apply_style(cell, c_data, align=align_left)

# Row 31: Summary Section II
ws_dst.row_dimensions[31].height = 22.05
tot_II = [
    (1, 'TOTAL WORK CONTENT DONE', align_left),
    (2, '5 Deliverables', align_center),
    (3, '3 Done / 2 Delayed', align_center),
    (4, '=SUM(D26:D30)', align_center),
    (5, '=SUM(E26:E30)', align_center),
    (6, '=AVERAGE(F26:F30)', align_center),
    (7, '5 Members', align_center),
    (8, 'Core AI & SePay Webhook Delivered, Voice 100% Complete; Long & Duy to resume in Week 11', align_left)
]
for c in range(1, 9):
    apply_style(ws_dst.cell(31, c), c_tot)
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
for c in range(1, 9):
    apply_style(ws_dst.cell(33, c), c_sec, align=align_left)
ws_dst.merge_cells('A33:H33')

# Row 34: Table Header Section III
ws_dst.row_dimensions[34].height = 22.05
headers_III = ['No.', 'Issue / Risk Description', None, 'Impact', 'Solution / Mitigation Action', None, None, 'Status']
for c in range(1, 9):
    cell = ws_dst.cell(34, c, headers_III[c-1])
    apply_style(cell, c_hdr, align=align_center)
ws_dst.merge_cells('B34:C34')
ws_dst.merge_cells('E34:G34')

# Rows 35-37: Issues identified during Week 10
issues_III = [
    (1, 'Google OAuth Defect: Frontend Sign-In uses simulated mock account modal instead of real Google OAuth 2.0 GIS handshake; backend lacks real Google token exchange.', 'Medium', 'Trang assigned to refactor authentication module using Google Identity Services SDK (@react-oauth/google) and backend token validation.', 'Open'),
    (2, 'Backend Development Delay (Long & Duy): Sales API and Kitchen/QA modules remain at 0% completion for 2 consecutive weeks due to university exam schedule.', 'High', 'Reassigned Thong to support Actor Sales operational workflow; Long and Duy commit daily working hours (22:00-24:00) to complete in Week 11.', 'In Progress'),
    (None, None, None, None, None)
]

for idx, iss in enumerate(issues_III):
    r = 35 + idx
    ws_dst.row_dimensions[r].height = 25.95 if iss[0] else 19.95
    # Col 1: No.
    cell = ws_dst.cell(r, 1, iss[0]); apply_style(cell, c_data, align=align_center)
    # Col 2-3: Description
    cell = ws_dst.cell(r, 2, iss[1]); apply_style(cell, c_data, align=align_left)
    apply_style(ws_dst.cell(r, 3), c_data)
    ws_dst.merge_cells(f'B{r}:C{r}')
    # Col 4: Impact
    cell = ws_dst.cell(r, 4, iss[2]); apply_style(cell, c_data, align=align_center)
    # Col 5-7: Solution
    cell = ws_dst.cell(r, 5, iss[3]); apply_style(cell, c_data, align=align_left)
    apply_style(ws_dst.cell(r, 6), c_data)
    apply_style(ws_dst.cell(r, 7), c_data)
    ws_dst.merge_cells(f'E{r}:G{r}')
    # Col 8: Status
    cell = ws_dst.cell(r, 8, iss[4]); apply_style(cell, c_data, align=align_center)

# Row 38: empty
ws_dst.row_dimensions[38].height = 12.0

# -------------------------------------------------------------------------
# Row 39: IV. PLAN CONTENT THE NEXT WEEK
# -------------------------------------------------------------------------
ws_dst.row_dimensions[39].height = 24.0
ws_dst['A39'] = 'IV. PLAN CONTENT THE NEXT WEEK (WEEK 11 — SPRINT 3 OPERATIONAL WORKFLOWS & REFACTORING)'
for c in range(1, 9):
    apply_style(ws_dst.cell(39, c), c_sec, align=align_left)
ws_dst.merge_cells('A39:H39')

# Row 40: Table Header Section IV
ws_dst.row_dimensions[40].height = 22.05
headers_IV = ['Task', 'Priority', 'Status', 'Estimate (Hours)', 'Estimate (%)', 'Target', 'Assignee', 'Notes']
for c in range(1, 9):
    cell = ws_dst.cell(40, c, headers_IV[c-1])
    apply_style(cell, c_hdr, align=align_center)

# Data rows for Section IV (Week 11 Plan)
tasks_IV = [
    ('System Integration, Multi-Service E2E Orchestration & Sprint 3 Review Preparation', 'Very High', 'To Do', 20, 1.0, 'Core Architecture', 'Phuc', 'Orchestrate full flow across AI Studio, SePay Webhook, Sales, Kitchen & Decorator'),
    ('Backend Sales API: Bakery Capacity Verification, Dynamic Pricing & Order Approval', 'High', 'To Do', 18, 1.0, 'Backend Sales', 'Long', 'Rewrite and complete Sales approval API & capacity check (Resumed)'),
    ('Sales Portal Workflow & Business Logic: Order Management & Approval Processing', 'Very High', 'To Do', 20, 1.0, 'Sales Feature', 'Thong', 'Implement Actor Sales operational workflow & UI approval integration'),
    ('Backend Kitchen & QA: Tier Structural Validation & Photo Inspection Logging', 'High', 'To Do', 18, 1.0, 'Backend Kitchen', 'Duy', 'Rewrite and complete Kitchen work order & QA logging (Resumed)'),
    ('Customer Authentication Refactor: Fix Google OAuth 2.0 Defect & Real Sign-In Handshake', 'High', 'To Do', 16, 1.0, 'Auth & Security', 'Trang', 'Replace mock modal with Google Identity Services SDK and backend token verification')
]

for idx, t in enumerate(tasks_IV):
    r = 41 + idx
    ws_dst.row_dimensions[r].height = 25.95
    cell = ws_dst.cell(r, 1, t[0]); apply_style(cell, c_data, align=align_left)
    cell = ws_dst.cell(r, 2, t[1]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 3, t[2]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 4, t[3]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 5, t[4]); apply_style(cell, c_data, align=align_center, num_format='0%')
    cell = ws_dst.cell(r, 6, t[5]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 7, t[6]); apply_style(cell, c_data, align=align_center)
    cell = ws_dst.cell(r, 8, t[7]); apply_style(cell, c_data, align=align_left)

# Row 46: Summary Section IV
ws_dst.row_dimensions[46].height = 22.05
tot_IV = [
    (1, 'TOTAL PLAN THE NEXT WEEK', align_left),
    (2, '5 Tasks (Full Backend 5 Members)', align_center),
    (3, 'Sprint 3 Operational Execution', align_center),
    (4, '=SUM(D41:D45)', align_center),
    (5, '=AVERAGE(E41:E45)', align_center),
    (6, 'Sprint 3 Backlog', align_center),
    (7, '5 Members', align_center),
    (8, 'Focus on Sales Workflow, Google OAuth Fix & Kitchen API', align_left)
]
for c in range(1, 9):
    apply_style(ws_dst.cell(46, c), c_tot)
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

c_sig_title = ws_src['B48']
c_sig_name = ws_src['B51']

cell = ws_dst['B48']; cell.value = 'MENTOR'; apply_style(cell, c_sig_title, align=align_center)
cell = ws_dst['F48']; cell.value = 'SCRUM MASTER'; apply_style(cell, c_sig_title, align=align_center)

cell = ws_dst['B49']; cell.value = '(Signature)'; apply_style(cell, c_data, align=align_center)
cell = ws_dst['F49']; cell.value = '(Signature)'; apply_style(cell, c_data, align=align_center)

cell = ws_dst['B51']; cell.value = 'M.Sc. Nguyen Dang Quang Huy'; apply_style(cell, c_sig_name, align=align_center)
cell = ws_dst['F51']; cell.value = 'Nguyen Huu Phuc'; apply_style(cell, c_sig_name, align=align_center)

ws_dst.merge_cells('B48:C48')
ws_dst.merge_cells('F48:G48')
ws_dst.merge_cells('B49:C49')
ws_dst.merge_cells('F49:G49')
ws_dst.merge_cells('B51:C51')
ws_dst.merge_cells('F51:G51')

wb_dst.save(dst_path)
print('Successfully generated full Weekly Meeting Report 6:', dst_path)
