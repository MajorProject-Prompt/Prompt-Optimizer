# TOON (Token-Oriented Object Notation) Empirical Benchmark Report

## 1. Executive Summary
Across 5 representative structured data schemas tested against the HuggingFace T5 tokenizer:
- **Total Baseline JSON Tokens:** 1161
- **Total TOON Tokens:** 554
- **Aggregate Token Reduction:** **52.28%**
- **Aggregate Character Reduction:** **52.21%**

---

## 2. Quantitative Results by Schema

| Schema / Payload Type | JSON Tokens | TOON Tokens | Token Savings (%) | JSON Chars | TOON Chars | Char Savings (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **E-Commerce Order Catalog (Uniform Tabular Array)** | 262 | 114 | **56.49%** | 652 | 293 | 55.06% |
| **Server Infrastructure Telemetry (Sensor Array)** | 346 | 137 | **60.40%** | 739 | 249 | 66.31% |
| **Security Roles & Access Permissions (Primitive Lists)** | 133 | 92 | **30.83%** | 331 | 239 | 27.79% |
| **Hierarchical Cloud Configuration (Nested Dicts)** | 150 | 96 | **36.00%** | 338 | 252 | 25.44% |
| **Customer Support Ticket Backlog (Mixed Schema)** | 270 | 115 | **57.41%** | 719 | 295 | 58.97% |
| **AGGREGATE TOTAL** | **1161** | **554** | **52.28%** | **2779** | **1328** | **52.21%** |

---

## 3. Schema Transformation Samples

### 1. E-Commerce Order Catalog (Uniform Tabular Array)
*5 items with identical scalar keys (id, product, price, qty, status)*

**Token Reduction:** 262 tokens -> 114 tokens (**56.49% saved**)

#### JSON Format:
```json
[
  {
    "id": 101,
    "product": "Wireless Mechanical Keyboard",
    "price": 89.99,
    "qty": 1,
    "status": "Shipped"
  },
  {
    "id": 102,
    "product": "Ergonomic Vertical Mouse",
    "price": 49.5,
    "qty": 2,
    "status": "Delivered"
  },
  {
    "id": 103,
    "product": "USB-C Dual 4K Docking Station",
    "price": 149.0,
    "qty": 1,
    "status": "Processing"
  },
  {
    "id": 104,
    "product": "Braided Thunderbolt 4 Cable 2m",
    "price": 29.95,
    "qty": 3,
    "status": "Shipped"
  },
  {
    "id": 105,
    "product": "Aluminum Monitor Riser Stand",
    "price": 39.99,
    "qty": 1,
    "status": "Delivered"
  }
]
```

#### TOON Format:
```toon
[5]{id,product,price,qty,status}:
  101,Wireless Mechanical Keyboard,89.99,1,Shipped
  102,Ergonomic Vertical Mouse,49.5,2,Delivered
  103,USB-C Dual 4K Docking Station,149.0,1,Processing
  104,Braided Thunderbolt 4 Cable 2m,29.95,3,Shipped
  105,Aluminum Monitor Riser Stand,39.99,1,Delivered
```

---

### 2. Server Infrastructure Telemetry (Sensor Array)
*6 cluster nodes reporting load and hardware states*

**Token Reduction:** 346 tokens -> 137 tokens (**60.40% saved**)

#### JSON Format:
```json
[
  {
    "host": "prod-api-01",
    "cpu_pct": 42.1,
    "mem_pct": 68.4,
    "active_conn": 1420,
    "healthy": true
  },
  {
    "host": "prod-api-02",
    "cpu_pct": 39.8,
    "mem_pct": 65.2,
    "active_conn": 1380,
    "healthy": true
  },
  {
    "host": "prod-api-03",
    "cpu_pct": 88.5,
    "mem_pct": 91.0,
    "active_conn": 3100,
    "healthy": false
  },
  {
    "host": "prod-db-01",
    "cpu_pct": 55.0,
    "mem_pct": 82.3,
    "active_conn": 540,
    "healthy": true
  },
  {
    "host": "prod-db-02",
    "cpu_pct": 21.4,
    "mem_pct": 44.1,
    "active_conn": 210,
    "healthy": true
  },
  {
    "host": "prod-cache-01",
    "cpu_pct": 15.2,
    "mem_pct": 78.9,
    "active_conn": 8900,
    "healthy": true
  }
]
```

#### TOON Format:
```toon
[6]{host,cpu_pct,mem_pct,active_conn,healthy}:
  prod-api-01,42.1,68.4,1420,true
  prod-api-02,39.8,65.2,1380,true
  prod-api-03,88.5,91.0,3100,false
  prod-db-01,55.0,82.3,540,true
  prod-db-02,21.4,44.1,210,true
  prod-cache-01,15.2,78.9,8900,true
```

---

### 3. Security Roles & Access Permissions (Primitive Lists)
*Nested object with multiple string/tag arrays*

**Token Reduction:** 133 tokens -> 92 tokens (**30.83% saved**)

#### JSON Format:
```json
{
  "user_id": "usr_99824",
  "department": "Infrastructure Security",
  "clearance_level": "Tier-3",
  "assigned_roles": [
    "secops_admin",
    "audit_viewer",
    "incident_responder",
    "firewall_manager"
  ],
  "allowed_subnets": [
    "10.0.0.0/16",
    "172.16.0.0/12",
    "192.168.1.0/24"
  ],
  "mfa_verified": true
}
```

#### TOON Format:
```toon
user_id: usr_99824
department: Infrastructure Security
clearance_level: Tier-3
assigned_roles[4]: secops_admin,audit_viewer,incident_responder,firewall_manager
allowed_subnets[3]: 10.0.0.0/16,172.16.0.0/12,192.168.1.0/24
mfa_verified: true
```

---

### 4. Hierarchical Cloud Configuration (Nested Dicts)
*Deep nested service configuration without arrays*

**Token Reduction:** 150 tokens -> 96 tokens (**36.00% saved**)

#### JSON Format:
```json
{
  "service": "prompt-optimizer-gateway",
  "deployment": {
    "cluster": "us-east-k8s",
    "replicas": 4,
    "autoscaling": {
      "min_replicas": 2,
      "max_replicas": 12,
      "target_cpu_pct": 75
    }
  },
  "security": {
    "tls_enabled": true,
    "cipher_suite": "TLS_AES_256_GCM_SHA384",
    "cors_allowed": false
  }
}
```

#### TOON Format:
```toon
service: prompt-optimizer-gateway
deployment:
  cluster: us-east-k8s
  replicas: 4
  autoscaling:
    min_replicas: 2
    max_replicas: 12
    target_cpu_pct: 75
security:
  tls_enabled: true
  cipher_suite: TLS_AES_256_GCM_SHA384
  cors_allowed: false
```

---

### 5. Customer Support Ticket Backlog (Mixed Schema)
*Dictionary containing metadata plus array of ticket records*

**Token Reduction:** 270 tokens -> 115 tokens (**57.41% saved**)

#### JSON Format:
```json
{
  "queue": "Enterprise Support Escalations",
  "sla_hours": 4,
  "tickets": [
    {
      "ticket_id": "T-401",
      "priority": "Urgent",
      "customer": "Acme Corp",
      "agent": "Alice",
      "status": "Investigating"
    },
    {
      "ticket_id": "T-402",
      "priority": "High",
      "customer": "Global Logistics",
      "agent": "Bob",
      "status": "Awaiting Customer"
    },
    {
      "ticket_id": "T-403",
      "priority": "Critical",
      "customer": "FinTech Hub",
      "agent": "Charlie",
      "status": "Patch Deployed"
    },
    {
      "ticket_id": "T-404",
      "priority": "Medium",
      "customer": "Retail Flow",
      "agent": "Alice",
      "status": "Resolved"
    }
  ]
}
```

#### TOON Format:
```toon
queue: Enterprise Support Escalations
sla_hours: 4
tickets[4]{ticket_id,priority,customer,agent,status}:
  T-401,Urgent,Acme Corp,Alice,Investigating
  T-402,High,Global Logistics,Bob,Awaiting Customer
  T-403,Critical,FinTech Hub,Charlie,Patch Deployed
  T-404,Medium,Retail Flow,Alice,Resolved
```

---

