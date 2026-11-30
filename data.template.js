/*
 * Auto DDL 離線版 — 最小資料範本
 * 使用方式：把這個檔案另存成 data.js（取代原本的範例），再依照 README.md 填入公司內部資料。
 * 下面只放了一個系統、一個廠、一個 Tag、一個物件，方便你確認格式。
 */
window.AUTODDL_DATA = {
  "today": "2026-11-30",
  "roles": { "eng": "工程師 王小明", "mgr": "主管 陳經理" },
  "grants": { "read": "APP_READ_ROLE", "write": "APP_WRITE_ROLE" },
  "systems": {
    "C0001": {
      "name": "範例系統",
      "fabs": ["F01"],
      "tags": {
        "M1.0.0.0": {
          "MAJOR/ALL/DEMO_SP.sp": "CREATE OR REPLACE PROCEDURE DEMO_SP IS\nBEGIN\n  NULL;\nEND;"
        },
        "M1.1.0.0": {
          "MAJOR/ALL/DEMO_SP.sp": "CREATE OR REPLACE PROCEDURE DEMO_SP IS\nBEGIN\n  DBMS_OUTPUT.PUT_LINE('v1.1');\nEND;"
        }
      }
    }
  },
  "changeTickets": {
    "C0001": [ { "id": "CP-0001", "fab": "F01", "date": "2026-11-30", "status": "已核准", "objects": ["DEMO_SP"] } ]
  },
  "live": {
    "C0001": { "F01": { "DEMO_SP": "CREATE OR REPLACE PROCEDURE DEMO_SP IS\nBEGIN\n  NULL;\nEND;" } }
  },
  "records": {
    "C0001": { "F01": { "DEMO_SP": { "content": "CREATE OR REPLACE PROCEDURE DEMO_SP IS\nBEGIN\n  NULL;\nEND;", "tag": "M1.0.0.0", "order": "1001" } } }
  },
  "orders": []
};
