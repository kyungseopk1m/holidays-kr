# holidays-kr

[![npm version](https://img.shields.io/npm/v/@kyungseopk1m/holidays-kr)](https://www.npmjs.com/package/@kyungseopk1m/holidays-kr)
[![npm downloads](https://img.shields.io/npm/dm/@kyungseopk1m/holidays-kr)](https://www.npmjs.com/package/@kyungseopk1m/holidays-kr)
[![license](https://img.shields.io/npm/l/@kyungseopk1m/holidays-kr)](LICENSE)
[![CI](https://github.com/kyungseopk1m/holidays-kr/actions/workflows/ci.yml/badge.svg)](https://github.com/kyungseopk1m/holidays-kr/actions/workflows/ci.yml)
[![CodeQL](https://github.com/kyungseopk1m/holidays-kr/actions/workflows/codeql.yml/badge.svg)](https://github.com/kyungseopk1m/holidays-kr/actions/workflows/codeql.yml)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/12257/badge)](https://www.bestpractices.dev/projects/12257)

[한국어](#한국어) | [English](#english)

---

## 한국어

### 소개

- 별도의 API 키 없이 단 한 번의 호출로 간편하게 데이터를 가져올 수 있습니다.
- 모든 데이터는 공공데이터포털을 통해 한국천문연구원의 공식 공휴일 데이터베이스에서 직접 제공됩니다.
- 2004년 이후의 공휴일 데이터를 제공하며, 매월 3회 정기 업데이트로 최신 정보를 유지합니다.
- 매년 다음 해의 공휴일 정보를 조회할 수 있지만, 2년 후의 데이터는 포함되지 않습니다.
- `commonjs`와 `ESM` 모두 지원합니다.

### 설치

```bash
npm i @kyungseopk1m/holidays-kr
```

### 사용법

```typescript
import { holidays } from "@kyungseopk1m/holidays-kr";

const result = await holidays("2025"); // 2025.01 ~ 2025.12 데이터
const range = await holidays("2010", "2015"); // 2010.01 ~ 2015.12 데이터
```

```javascript
// CommonJS
const { holidays } = require("@kyungseopk1m/holidays-kr");

holidays("2025").then((result) => console.log(result));
```

### 반환 데이터

| 속성    | 설명                 |
| ------- | -------------------- |
| success | API 호출 성공 여부   |
| message | 응답 메시지          |
| name    | 공휴일 이름 (한글)   |
| date    | YYYYMMDD 형식의 날짜 |

<br>

```typescript
interface response {
  success: boolean;
  message: string;
  data: example[];
}

interface example {
  date: number;
  name: string;
}
```

데이터가 아직 없는 연도(예: 2년 후)는 `success: true`, `data: []`로 반환됩니다.

### 옵션

세 번째 인자입니다.

```typescript
const result = await holidays("2025", undefined, {
  signal: AbortSignal.timeout(3000),
});
```

| 옵션      | 설명                                        |
| --------- | ------------------------------------------- |
| `baseUrl` | 데이터 출처. 기본값은 내장 엔드포인트       |
| `signal`  | 요청 취소와 타임아웃. 기본값은 10초         |

`baseUrl`은 `HOLIDAYS_KR_BASE_URL` 환경 변수로도 지정할 수 있고, 옵션값이 우선합니다.

### 영업일

```typescript
import {
  isHoliday,
  isBusinessDay,
  addBusinessDays,
  countBusinessDays,
} from "@kyungseopk1m/holidays-kr";

await isHoliday(20261009); // true
await isBusinessDay(20261005); // false (대체공휴일)
await addBusinessDays(20261002, 1); // 20261006
await countBusinessDays(20261001, 20261009); // 5
```

날짜는 `YYYYMMDD` 형식의 숫자로 주고받습니다. 토·일요일과 공휴일은 영업일에서 제외합니다. `countBusinessDays`는 시작일과 종료일을 모두 셉니다. 마지막 인자로 `holidays()`와 같은 옵션을 받습니다.

`holidays()`와 달리 실패하면 예외를 던집니다. 데이터가 아직 없는 연도의 날짜를 넣으면 `RangeError`가 발생합니다.

### 24절기·잡절

```typescript
import { solarTerms, sundryDays } from "@kyungseopk1m/holidays-kr";

const terms = await solarTerms("2026"); // 입춘, 하지 등
const days = await sundryDays("2026"); // 초복, 단오 등
```

인자와 반환 형태는 `holidays()`와 같습니다. 단, `HOLIDAYS_KR_BASE_URL`은 적용되지 않습니다. 잡절 항목은 연도마다 구성이 다릅니다.

### 캐시

조회한 연도는 24시간 동안 메모리에 캐시됩니다. 데이터가 없는 연도도 같습니다. 비우려면 `clearCache()`를 호출합니다.

### 라이선스

[MIT](LICENSE)

### 기여하기

기여 방법과 필수 테스트는 [CONTRIBUTING.md](CONTRIBUTING.md)를 참고하세요.

---

## English

### Introduction

- No need for a separate API key—just fetch data effortlessly with a single call.
- All data is sourced directly from the Korea Astronomical Research Institute's official holiday database via the Public Data Portal.
- Holiday data is available from 2004 onward, with regular updates three times a month to keep it current.
- You can retrieve holiday information for the upcoming year annually, but data for the year after next is not included.
- Supports both `commonjs` and `ESM`.

### Install

```bash
npm i @kyungseopk1m/holidays-kr
```

### Usage

```typescript
import { holidays } from "@kyungseopk1m/holidays-kr";

const result = await holidays("2025"); // Data from 2025.01 to 2025.12
const range = await holidays("2010", "2015"); // Data from 2010.01 to 2015.12
```

```javascript
// CommonJS
const { holidays } = require("@kyungseopk1m/holidays-kr");

holidays("2025").then((result) => console.log(result));
```

### Output

| Property | Description               |
| -------- | ------------------------- |
| success  | API call success status   |
| message  | Response message          |
| name     | Holiday name (in Korean)  |
| date     | Date in 'YYYYMMDD' format |

<br>

```typescript
interface response {
  success: boolean;
  message: string;
  data: example[];
}

interface example {
  date: number;
  name: string;
}
```

Years with no published data yet (e.g. two years ahead) return `success: true` with `data: []`.

### Options

The third argument.

```typescript
const result = await holidays("2025", undefined, {
  signal: AbortSignal.timeout(3000),
});
```

| Option    | Description                                       |
| --------- | ------------------------------------------------- |
| `baseUrl` | Data source. Defaults to the built-in endpoint     |
| `signal`  | Cancellation and timeout. Defaults to 10 seconds   |

`baseUrl` can also be set through `HOLIDAYS_KR_BASE_URL`, and the option takes precedence.

### Business days

```typescript
import {
  isHoliday,
  isBusinessDay,
  addBusinessDays,
  countBusinessDays,
} from "@kyungseopk1m/holidays-kr";

await isHoliday(20261009); // true
await isBusinessDay(20261005); // false (substitute holiday)
await addBusinessDays(20261002, 1); // 20261006
await countBusinessDays(20261001, 20261009); // 5
```

Dates are `YYYYMMDD` numbers. Saturdays, Sundays and public holidays are not business days, and `countBusinessDays` includes both ends. The last argument takes the same options as `holidays()`.

Unlike `holidays()`, these functions throw on failure. A year with no published data yet throws a `RangeError`.

### Solar terms and sundry days

```typescript
import { solarTerms, sundryDays } from "@kyungseopk1m/holidays-kr";

const terms = await solarTerms("2026"); // 입춘, 하지, ...
const days = await sundryDays("2026"); // 초복, 단오, ...
```

Arguments and return shape match `holidays()`. `HOLIDAYS_KR_BASE_URL` does not apply. The set of sundry days varies by year.

### Caching

Fetched years are cached in memory for 24 hours, including years with no data. Call `clearCache()` to drop it.

### License

[MIT](LICENSE)

### Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution requirements and the
required test commands.
