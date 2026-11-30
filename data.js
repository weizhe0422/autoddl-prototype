/*
 * Auto DDL 離線版 — 資料檔
 * 這個檔案的內容全部是虛構的範例資料。替換成公司內部資料時，只要維持相同的結構即可。
 * 各欄位說明請看 README.md。改完後直接重新整理 index.html。
 */
window.AUTODDL_DATA = {
  "today": "2026-11-30",
  "roles": {
    "eng": "工程師 小陳",
    "mgr": "主管 林經理"
  },
  "grants": {
    "read": "APP_READ_ROLE",
    "write": "APP_WRITE_ROLE"
  },
  "systems": {
    "C1234": {
      "name": "訂單計價系統",
      "fabs": [
        "F99",
        "F12"
      ],
      "tags": {
        "M1.0.0.0": {
          "MAJOR/ALL/XXX_SP.sp": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/V_ORDER_SUM.sql": "CREATE OR REPLACE VIEW V_ORDER_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "MAJOR/F99/YY_SP.sp": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/F12/YY_SP.sp": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F12 專用：量測站扣除\n  v_rate := v_rate - fab12_metro(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MINOR/ALL/T_ORDER_HIST.sql": "CREATE TABLE T_ORDER_HIST (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_ORDER_HIST PRIMARY KEY (ID)\n);"
        },
        "M1.1.0.0": {
          "MAJOR/ALL/XXX_SP.sp": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/V_ORDER_SUM.sql": "CREATE OR REPLACE VIEW V_ORDER_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n       , SUM(RUSH_FEE) AS RUSH_FEE\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "MAJOR/ALL/T_TMP_ORDER.sql": "CREATE TABLE T_TMP_ORDER (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_TMP_ORDER PRIMARY KEY (ID)\n);",
          "MAJOR/F99/YY_SP.sp": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF cust_level(p_id) = 'VIP' THEN\n    v_rate := v_rate + 0.03;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/F99/NOTE.sql": "-- 說明：這次異動的備註",
          "MAJOR/F12/YY_SP.sp": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F12 專用：量測站扣除\n  v_rate := v_rate - fab12_metro(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MINOR/ALL/T_ORDER_HIST.sql": "CREATE TABLE T_ORDER_HIST (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_ORDER_HIST PRIMARY KEY (ID)\n);\nCREATE INDEX IX_T_ORDER_HIST_FAB ON T_ORDER_HIST (FAB);"
        },
        "D1.2.0.1": {
          "MAJOR/ALL/XXX_SP.sp": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.15;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/YY_SP.sp": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/F99/YY_SP.sp": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;"
        }
      }
    },
    "C5678": {
      "name": "出貨費用系統",
      "fabs": [
        "F12",
        "F77"
      ],
      "tags": {
        "M2.2.0.0": {
          "MINOR/ALL/T_SHIP.sql": "CREATE TABLE T_SHIP (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP PRIMARY KEY (ID)\n);",
          "MINOR/F12/T_SHIP_FEE.sql": "CREATE TABLE T_SHIP_FEE (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP_FEE PRIMARY KEY (ID)\n);",
          "MAJOR/ALL/SHIP_FEE.prc": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;"
        },
        "M2.3.0.0": {
          "MINOR/ALL/T_SHIP.sql": "CREATE TABLE T_SHIP (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  NOTE      VARCHAR2(200),\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP PRIMARY KEY (ID)\n);",
          "MINOR/F12/T_SHIP_FEE.sql": "CREATE TABLE T_SHIP_FEE (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  FEE       NUMBER(10,2),\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP_FEE PRIMARY KEY (ID)\n);",
          "MAJOR/ALL/SHIP_FEE.prc": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;"
        }
      }
    },
    "C2001": {
      "name": "計費系統",
      "fabs": [
        "F99",
        "F12"
      ],
      "tags": {
        "M1.3.0.0": {
          "MAJOR/ALL/FEE_CALC_SP.sp": "CREATE OR REPLACE PROCEDURE FEE_CALC_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/V_FEE_SUM.sql": "CREATE OR REPLACE VIEW V_FEE_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "MAJOR/F99/FEE_RULE_SP.sp": "CREATE OR REPLACE PROCEDURE FEE_RULE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/FEE_RATE_FN.fnc": "CREATE OR REPLACE FUNCTION FEE_RATE_FN(p_id IN NUMBER) RETURN NUMBER IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);\nEND;",
          "MAJOR/ALL/FEE_POST_SP.sp": "CREATE OR REPLACE PROCEDURE FEE_POST_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/V_FEE_DAILY.sql": "CREATE OR REPLACE VIEW V_FEE_DAILY AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;"
        },
        "M1.4.0.0": {
          "MAJOR/ALL/FEE_CALC_SP.sp": "CREATE OR REPLACE PROCEDURE FEE_CALC_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/V_FEE_SUM.sql": "CREATE OR REPLACE VIEW V_FEE_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n       , SUM(RUSH_FEE) AS RUSH_FEE\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "MAJOR/F99/FEE_RULE_SP.sp": "CREATE OR REPLACE PROCEDURE FEE_RULE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF cust_level(p_id) = 'VIP' THEN\n    v_rate := v_rate + 0.03;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/FEE_RATE_FN.fnc": "CREATE OR REPLACE FUNCTION FEE_RATE_FN(p_id IN NUMBER) RETURN NUMBER IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF cust_level(p_id) = 'VIP' THEN\n    v_rate := v_rate + 0.03;\n  END IF;\n  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);\nEND;",
          "MAJOR/ALL/FEE_POST_SP.sp": "CREATE OR REPLACE PROCEDURE FEE_POST_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/V_FEE_DAILY.sql": "CREATE OR REPLACE VIEW V_FEE_DAILY AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n       , SUM(RUSH_FEE) AS RUSH_FEE\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;"
        }
      }
    },
    "C1236": {
      "name": "報價系統",
      "fabs": [
        "F77",
        "F99"
      ],
      "tags": {
        "M3.3.0.0": {
          "MAJOR/ALL/QUOTE_SP.sql": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/F77/QUOTE_SP.sql": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F77 專用：報價有效期\n  check_quote_valid(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;"
        },
        "M3.4.0.0": {
          "MAJOR/ALL/QUOTE_SP.sql": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF cust_level(p_id) = 'VIP' THEN\n    v_rate := v_rate + 0.03;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/F77/QUOTE_SP.sql": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF cust_level(p_id) = 'VIP' THEN\n    v_rate := v_rate + 0.03;\n  END IF;\n  -- F77 專用：報價有效期\n  check_quote_valid(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "MAJOR/ALL/QUOTE_CALC.fnc": "CREATE OR REPLACE FUNCTION QUOTE_CALC(p_id IN NUMBER) RETURN NUMBER IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);\nEND;"
        }
      }
    }
  },
  "changeTickets": {
    "C1234": [
      {
        "id": "CP-2410",
        "fab": "F99",
        "date": "2026-11-30",
        "status": "已核准",
        "objects": [
          "NOTE",
          "T_ORDER_HIST",
          "T_TMP_ORDER",
          "V_ORDER_SUM",
          "XXX_SP",
          "YY_SP"
        ]
      },
      {
        "id": "CP-2418",
        "fab": "F12",
        "date": "2026-12-02",
        "status": "已核准",
        "objects": [
          "NOTE",
          "T_ORDER_HIST",
          "T_TMP_ORDER",
          "V_ORDER_SUM",
          "XXX_SP",
          "YY_SP"
        ]
      },
      {
        "id": "CP-2421",
        "fab": "F99",
        "date": "2026-12-07",
        "status": "已核准",
        "objects": [
          "NOTE",
          "T_ORDER_HIST",
          "T_TMP_ORDER",
          "V_ORDER_SUM",
          "XXX_SP",
          "YY_SP"
        ]
      }
    ],
    "C5678": [
      {
        "id": "CP-2411",
        "fab": "F12",
        "date": "2026-11-30",
        "status": "已核准",
        "objects": [
          "SHIP_FEE",
          "T_SHIP",
          "T_SHIP_FEE"
        ]
      },
      {
        "id": "CP-2441",
        "fab": "F12",
        "date": "2026-11-30",
        "status": "已核准",
        "objects": [
          "SHIP_FEE",
          "T_SHIP",
          "T_SHIP_FEE"
        ]
      },
      {
        "id": "CP-2440",
        "fab": "F77",
        "date": "2026-11-30",
        "status": "已核准",
        "objects": [
          "SHIP_FEE",
          "T_SHIP",
          "T_SHIP_FEE"
        ]
      },
      {
        "id": "CP-2420",
        "fab": "F77",
        "date": "2026-12-03",
        "status": "已核准",
        "objects": [
          "SHIP_FEE",
          "T_SHIP",
          "T_SHIP_FEE"
        ]
      }
    ],
    "C1236": [
      {
        "id": "CP-2415",
        "fab": "F77",
        "date": "2026-11-30",
        "status": "已核准",
        "objects": [
          "QUOTE_CALC",
          "QUOTE_SP"
        ]
      },
      {
        "id": "CP-2422",
        "fab": "F99",
        "date": "2026-12-01",
        "status": "已核准",
        "objects": [
          "QUOTE_CALC",
          "QUOTE_SP"
        ]
      }
    ],
    "C2001": [
      {
        "id": "CP-2430",
        "fab": "F99",
        "date": "2026-11-30",
        "status": "已核准",
        "objects": [
          "FEE_CALC_SP",
          "FEE_POST_SP",
          "FEE_RATE_FN",
          "FEE_RULE_SP",
          "V_FEE_DAILY",
          "V_FEE_SUM"
        ]
      },
      {
        "id": "CP-2433",
        "fab": "F12",
        "date": "2026-12-04",
        "status": "已核准",
        "objects": [
          "FEE_CALC_SP",
          "FEE_POST_SP",
          "FEE_RATE_FN",
          "FEE_RULE_SP",
          "V_FEE_DAILY",
          "V_FEE_SUM"
        ]
      }
    ]
  },
  "live": {
    "C1234": {
      "F99": {
        "XXX_SP": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "V_ORDER_SUM": "CREATE OR REPLACE VIEW V_ORDER_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
        "YY_SP": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "T_ORDER_HIST": "CREATE TABLE T_ORDER_HIST (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_ORDER_HIST PRIMARY KEY (ID)\n);"
      },
      "F12": {
        "XXX_SP": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "V_ORDER_SUM": "CREATE OR REPLACE VIEW V_ORDER_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
        "YY_SP": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F12 專用：量測站扣除\n  v_rate := v_rate - fab12_metro(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "T_ORDER_HIST": "CREATE TABLE T_ORDER_HIST (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_ORDER_HIST PRIMARY KEY (ID)\n);"
      }
    },
    "C5678": {
      "F12": {
        "T_SHIP": "CREATE TABLE T_SHIP (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  NOTE      VARCHAR2(200),\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP PRIMARY KEY (ID)\n);",
        "T_SHIP_FEE": "CREATE TABLE T_SHIP_FEE (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP_FEE PRIMARY KEY (ID)\n);",
        "SHIP_FEE": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;"
      },
      "F77": {
        "T_SHIP": "CREATE TABLE T_SHIP (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP PRIMARY KEY (ID)\n);",
        "SHIP_FEE": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  -- 線上直接修改：臨時調整\n  v_rate := v_rate + 0.01;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;"
      }
    },
    "C1236": {
      "F77": {
        "QUOTE_SP": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F77 專用：報價有效期\n  check_quote_valid(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;"
      },
      "F99": {
        "QUOTE_SP": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;"
      }
    },
    "C2001": {
      "F99": {
        "FEE_CALC_SP": "CREATE OR REPLACE PROCEDURE FEE_CALC_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "V_FEE_SUM": "CREATE OR REPLACE VIEW V_FEE_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n       , SUM(RUSH_FEE) AS RUSH_FEE\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
        "FEE_RULE_SP": "CREATE OR REPLACE PROCEDURE FEE_RULE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "FEE_RATE_FN": "CREATE OR REPLACE FUNCTION FEE_RATE_FN(p_id IN NUMBER) RETURN NUMBER IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);\nEND;",
        "FEE_POST_SP": "CREATE OR REPLACE PROCEDURE FEE_POST_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "V_FEE_DAILY": "CREATE OR REPLACE VIEW V_FEE_DAILY AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;"
      },
      "F12": {
        "FEE_CALC_SP": "CREATE OR REPLACE PROCEDURE FEE_CALC_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "V_FEE_SUM": "CREATE OR REPLACE VIEW V_FEE_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
        "FEE_RATE_FN": "CREATE OR REPLACE FUNCTION FEE_RATE_FN(p_id IN NUMBER) RETURN NUMBER IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);\nEND;",
        "FEE_POST_SP": "CREATE OR REPLACE PROCEDURE FEE_POST_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
        "V_FEE_DAILY": "CREATE OR REPLACE VIEW V_FEE_DAILY AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;"
      }
    }
  },
  "records": {
    "C1234": {
      "F99": {
        "XXX_SP": {
          "content": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.0.0.0",
          "order": "1101"
        },
        "V_ORDER_SUM": {
          "content": "CREATE OR REPLACE VIEW V_ORDER_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "tag": "M1.0.0.0",
          "order": "1101"
        },
        "YY_SP": {
          "content": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.0.0.0",
          "order": "1101"
        },
        "T_ORDER_HIST": {
          "content": "CREATE TABLE T_ORDER_HIST (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_ORDER_HIST PRIMARY KEY (ID)\n);",
          "tag": "M1.0.0.0",
          "order": "1101"
        }
      },
      "F12": {
        "XXX_SP": {
          "content": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.0.0.0",
          "order": "1101"
        },
        "V_ORDER_SUM": {
          "content": "CREATE OR REPLACE VIEW V_ORDER_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "tag": "M1.0.0.0",
          "order": "1101"
        },
        "YY_SP": {
          "content": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F12 專用：量測站扣除\n  v_rate := v_rate - fab12_metro(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.0.0.0",
          "order": "1101"
        },
        "T_ORDER_HIST": {
          "content": "CREATE TABLE T_ORDER_HIST (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_ORDER_HIST PRIMARY KEY (ID)\n);",
          "tag": "M1.0.0.0",
          "order": "1101"
        }
      }
    },
    "C5678": {
      "F12": {
        "T_SHIP": {
          "content": "CREATE TABLE T_SHIP (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP PRIMARY KEY (ID)\n);",
          "tag": "M2.2.0.0",
          "order": "1088"
        },
        "T_SHIP_FEE": {
          "content": "CREATE TABLE T_SHIP_FEE (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP_FEE PRIMARY KEY (ID)\n);",
          "tag": "M2.2.0.0",
          "order": "1088"
        },
        "SHIP_FEE": {
          "content": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M2.3.0.0",
          "order": "1151",
          "prev": {
            "content": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- 線上直接修改：臨時調整\n  v_rate := v_rate + 0.01;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
            "tag": "",
            "order": "1151",
            "outside": true,
            "recordTag": "M2.2.0.0"
          }
        }
      },
      "F77": {
        "T_SHIP": {
          "content": "CREATE TABLE T_SHIP (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP PRIMARY KEY (ID)\n);",
          "tag": "M2.2.0.0",
          "order": "1088"
        },
        "SHIP_FEE": {
          "content": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  IF is_rush(p_id) = 'Y' THEN\n    v_fee := 0.10;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M2.3.0.0",
          "order": "1150",
          "prev": {
            "content": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
            "tag": "M2.2.0.0",
            "order": "1150",
            "outside": false,
            "recordTag": "M2.2.0.0"
          }
        }
      }
    },
    "C1236": {
      "F77": {
        "QUOTE_SP": {
          "content": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F77 專用：報價有效期\n  check_quote_valid(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M3.3.0.0",
          "order": "1070"
        }
      },
      "F99": {
        "QUOTE_SP": {
          "content": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M3.3.0.0",
          "order": "1070"
        }
      }
    },
    "C2001": {
      "F99": {
        "FEE_CALC_SP": {
          "content": "CREATE OR REPLACE PROCEDURE FEE_CALC_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "V_FEE_SUM": {
          "content": "CREATE OR REPLACE VIEW V_FEE_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "FEE_RULE_SP": {
          "content": "CREATE OR REPLACE PROCEDURE FEE_RULE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "FEE_RATE_FN": {
          "content": "CREATE OR REPLACE FUNCTION FEE_RATE_FN(p_id IN NUMBER) RETURN NUMBER IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);\nEND;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "FEE_POST_SP": {
          "content": "CREATE OR REPLACE PROCEDURE FEE_POST_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "V_FEE_DAILY": {
          "content": "CREATE OR REPLACE VIEW V_FEE_DAILY AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "tag": "M1.3.0.0",
          "order": "1090"
        }
      },
      "F12": {
        "FEE_CALC_SP": {
          "content": "CREATE OR REPLACE PROCEDURE FEE_CALC_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "V_FEE_SUM": {
          "content": "CREATE OR REPLACE VIEW V_FEE_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "FEE_RATE_FN": {
          "content": "CREATE OR REPLACE FUNCTION FEE_RATE_FN(p_id IN NUMBER) RETURN NUMBER IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);\nEND;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "FEE_POST_SP": {
          "content": "CREATE OR REPLACE PROCEDURE FEE_POST_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "tag": "M1.3.0.0",
          "order": "1090"
        },
        "V_FEE_DAILY": {
          "content": "CREATE OR REPLACE VIEW V_FEE_DAILY AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "tag": "M1.3.0.0",
          "order": "1090"
        }
      }
    }
  },
  "orders": [
    {
      "id": "9020",
      "date": "2026-11-29",
      "type": "Major",
      "purpose": "keep",
      "cid": "C2001",
      "fab": "F99",
      "tag": "M1.4.0.0",
      "cp": "CP-2430",
      "sign": "已簽核",
      "closed": false,
      "objects": [
        {
          "path": "MAJOR/ALL/FEE_CALC_SP.sp",
          "status": "Success",
          "runs": 1,
          "before": "CREATE OR REPLACE PROCEDURE FEE_CALC_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": "CREATE OR REPLACE PROCEDURE FEE_CALC_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "note": ""
        },
        {
          "path": "MAJOR/ALL/V_FEE_SUM.sql",
          "status": "Success",
          "runs": 1,
          "before": "CREATE OR REPLACE VIEW V_FEE_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "backup": "CREATE OR REPLACE VIEW V_FEE_SUM AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "note": ""
        },
        {
          "path": "MAJOR/F99/FEE_RULE_SP.sp",
          "status": "Fail",
          "runs": 1,
          "before": "CREATE OR REPLACE PROCEDURE FEE_RULE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": "CREATE OR REPLACE PROCEDURE FEE_RULE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "note": ""
        },
        {
          "path": "MAJOR/ALL/FEE_RATE_FN.fnc",
          "status": "Wait",
          "runs": 0,
          "before": "CREATE OR REPLACE FUNCTION FEE_RATE_FN(p_id IN NUMBER) RETURN NUMBER IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);\nEND;",
          "backup": null,
          "note": ""
        },
        {
          "path": "MAJOR/ALL/FEE_POST_SP.sp",
          "status": "Wait",
          "runs": 0,
          "before": "CREATE OR REPLACE PROCEDURE FEE_POST_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": null,
          "note": ""
        },
        {
          "path": "MAJOR/ALL/V_FEE_DAILY.sql",
          "status": "Wait",
          "runs": 0,
          "before": "CREATE OR REPLACE VIEW V_FEE_DAILY AS\n  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT\n    FROM T_ORDER\n   GROUP BY ORDER_ID, FAB;",
          "backup": null,
          "note": ""
        }
      ],
      "log": [
        {
          "date": "2026-11-29",
          "who": "eng",
          "text": "開單：Major，正式上線，C2001 · F99 · Tag M1.4.0.0 · CP-2430"
        },
        {
          "date": "2026-11-29",
          "who": "sys",
          "text": "讀取 F99 線上內容並比對：6 個物件有差異"
        },
        {
          "date": "2026-11-29",
          "who": "mgr",
          "text": "簽核"
        },
        {
          "date": "2026-11-30",
          "who": "eng",
          "text": "Run #1 FEE_CALC_SP：Success"
        },
        {
          "date": "2026-11-30",
          "who": "eng",
          "text": "Run #2 V_FEE_SUM：Success"
        },
        {
          "date": "2026-11-30",
          "who": "eng",
          "text": "Run #3 FEE_RULE_SP：Fail（DBA API 回傳錯誤），平台已自動還原到基準"
        }
      ]
    },
    {
      "id": "9012",
      "date": "2026-11-30",
      "type": "Major",
      "purpose": "keep",
      "cid": "C1236",
      "fab": "F77",
      "tag": "M3.4.0.0",
      "cp": "CP-2415",
      "sign": "待簽核",
      "closed": false,
      "objects": [
        {
          "path": "MAJOR/F77/QUOTE_SP.sql",
          "status": "Wait",
          "runs": 0,
          "before": "CREATE OR REPLACE PROCEDURE QUOTE_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F77 專用：報價有效期\n  check_quote_valid(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": null,
          "note": ""
        }
      ],
      "log": [
        {
          "date": "2026-11-30",
          "who": "eng",
          "text": "開單：Major，正式上線，C1236 · F77 · Tag M3.4.0.0 · CP-2415"
        },
        {
          "date": "2026-11-30",
          "who": "sys",
          "text": "讀取 F77 線上的 QUOTE_SP，和這次內容比對：1 個物件有差異"
        }
      ]
    },
    {
      "id": "1234",
      "date": "2026-11-01",
      "type": "Major",
      "purpose": "restore",
      "cid": "C1234",
      "fab": "F99",
      "tag": "M1.1.0.0",
      "cp": "CP-2410",
      "sign": "已簽核",
      "closed": false,
      "objects": [
        {
          "path": "MAJOR/ALL/XXX_SP.sp",
          "status": "Success",
          "runs": 1,
          "before": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "note": ""
        },
        {
          "path": "MAJOR/F99/YY_SP.sp",
          "status": "Wait",
          "runs": 0,
          "before": "CREATE OR REPLACE PROCEDURE YY_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- F99 專用：夜班加成\n  v_rate := v_rate + fab99_night(p_id);\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": null,
          "note": ""
        }
      ],
      "log": [
        {
          "date": "2026-11-01",
          "who": "eng",
          "text": "開單：Major，測試後還原，C1234 · F99 · Tag M1.1.0.0 · CP-2410"
        },
        {
          "date": "2026-11-01",
          "who": "sys",
          "text": "讀取 F99 線上內容並比對：2 個物件有差異"
        },
        {
          "date": "2026-11-29",
          "who": "mgr",
          "text": "簽核"
        },
        {
          "date": "2026-11-30",
          "who": "sys",
          "text": "XXX_SP 就緒檢查通過，擷取還原基準 [[a267dcf]]"
        },
        {
          "date": "2026-11-30",
          "who": "eng",
          "text": "Run XXX_SP：Success，線上內容 [[3ce51f7]]"
        }
      ]
    },
    {
      "id": "5678",
      "date": "2026-10-29",
      "type": "Minor",
      "purpose": "keep",
      "cid": "C5678",
      "fab": "F12",
      "tag": "M2.3.0.0",
      "cp": "CP-2411",
      "sign": "已簽核",
      "closed": false,
      "objects": [
        {
          "path": "MINOR/ALL/T_SHIP.sql",
          "status": "Success",
          "runs": 1,
          "before": "CREATE TABLE T_SHIP (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP PRIMARY KEY (ID)\n);",
          "backup": "CREATE TABLE T_SHIP (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP PRIMARY KEY (ID)\n);",
          "note": ""
        },
        {
          "path": "MINOR/F12/T_SHIP_FEE.sql",
          "status": "Fail",
          "runs": 1,
          "before": "CREATE TABLE T_SHIP_FEE (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP_FEE PRIMARY KEY (ID)\n);",
          "backup": "CREATE TABLE T_SHIP_FEE (\n  ID        NUMBER        NOT NULL,\n  FAB       VARCHAR2(10)  NOT NULL,\n  UPDATE_TM DATE          DEFAULT SYSDATE,\n  CONSTRAINT PK_T_SHIP_FEE PRIMARY KEY (ID)\n);",
          "note": ""
        }
      ],
      "log": [
        {
          "date": "2026-10-29",
          "who": "eng",
          "text": "開單：Minor，正式上線，C5678 · F12 · Tag M2.3.0.0 · CP-2411"
        },
        {
          "date": "2026-11-29",
          "who": "mgr",
          "text": "簽核"
        },
        {
          "date": "2026-11-30",
          "who": "eng",
          "text": "Run T_SHIP：Success"
        },
        {
          "date": "2026-11-30",
          "who": "eng",
          "text": "Run T_SHIP_FEE：Fail（DBA API 回傳錯誤）"
        }
      ]
    },
    {
      "id": "1150",
      "date": "2026-11-27",
      "type": "Major",
      "purpose": "keep",
      "cid": "C5678",
      "fab": "F77",
      "tag": "M2.3.0.0",
      "cp": "CP-2419",
      "sign": "已簽核",
      "closed": true,
      "objects": [
        {
          "path": "MAJOR/ALL/SHIP_FEE.prc",
          "status": "Success",
          "runs": 1,
          "before": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "note": ""
        }
      ],
      "log": [
        {
          "date": "2026-11-26",
          "who": "eng",
          "text": "開單：Major，正式上線，C5678 · F77 · Tag M2.3.0.0 · CP-2419"
        },
        {
          "date": "2026-11-26",
          "who": "mgr",
          "text": "簽核"
        },
        {
          "date": "2026-11-27",
          "who": "eng",
          "text": "Run SHIP_FEE：Success"
        },
        {
          "date": "2026-11-27",
          "who": "sys",
          "text": "結案：更新 F77 的版本紀錄為 Tag M2.3.0.0，回寫 CP-2419"
        }
      ]
    },
    {
      "id": "1151",
      "date": "2026-11-24",
      "type": "Major",
      "purpose": "keep",
      "cid": "C5678",
      "fab": "F12",
      "tag": "M2.3.0.0",
      "cp": "CP-2416",
      "sign": "已簽核",
      "closed": true,
      "objects": [
        {
          "path": "MAJOR/ALL/SHIP_FEE.prc",
          "status": "Success",
          "runs": 1,
          "before": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- 線上直接修改：臨時調整\n  v_rate := v_rate + 0.01;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": "CREATE OR REPLACE PROCEDURE SHIP_FEE(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  -- 線上直接修改：臨時調整\n  v_rate := v_rate + 0.01;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "note": ""
        }
      ],
      "log": [
        {
          "date": "2026-11-23",
          "who": "eng",
          "text": "開單：Major，正式上線，C5678 · F12 · Tag M2.3.0.0 · CP-2416"
        },
        {
          "date": "2026-11-23",
          "who": "sys",
          "text": "讀取 F12 線上內容並比對：1 個物件有差異；有物件的線上內容不是最後部署的版本"
        },
        {
          "date": "2026-11-23",
          "who": "mgr",
          "text": "簽核"
        },
        {
          "date": "2026-11-24",
          "who": "sys",
          "text": "SHIP_FEE 部署前自動備份線上內容 [[25b2537]]（流程外版本，和紀錄中的 Tag M2.2.0.0 不同）"
        },
        {
          "date": "2026-11-24",
          "who": "eng",
          "text": "Run SHIP_FEE：Success"
        },
        {
          "date": "2026-11-24",
          "who": "sys",
          "text": "結案：更新 F12 的版本紀錄為 Tag M2.3.0.0，回寫 CP-2416"
        }
      ]
    },
    {
      "id": "1101",
      "date": "2026-10-16",
      "type": "Major",
      "purpose": "keep",
      "cid": "C1234",
      "fab": "F99",
      "tag": "M1.0.0.0",
      "cp": "CP-2350",
      "sign": "已簽核",
      "closed": true,
      "objects": [
        {
          "path": "MAJOR/ALL/XXX_SP.sp",
          "status": "Success",
          "runs": 1,
          "before": "CREATE OR REPLACE PROCEDURE XXX_SP(p_id IN NUMBER) IS\n  v_rate NUMBER := 0;\n  v_fee  NUMBER := 0;\nBEGIN\n  IF order_qty(p_id) >= 100 THEN\n    v_rate := v_rate + 0.05;\n  END IF;\n  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));\nEND;",
          "backup": null,
          "note": ""
        }
      ],
      "log": [
        {
          "date": "2026-10-16",
          "who": "eng",
          "text": "開單"
        },
        {
          "date": "2026-10-17",
          "who": "mgr",
          "text": "簽核"
        },
        {
          "date": "2026-10-23",
          "who": "eng",
          "text": "Run XXX_SP：Success"
        },
        {
          "date": "2026-10-23",
          "who": "sys",
          "text": "結案：更新版本紀錄，回寫 CP-2350"
        }
      ]
    }
  ]
};
