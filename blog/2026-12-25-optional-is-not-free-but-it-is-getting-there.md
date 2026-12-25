---
slug: optional-is-not-free-but-it-is-getting-there
title: Optional Is Not Free, But It Is Getting There
authors: [ vulinh64 ]
tags: [ java ]
description: I said the JVM could not optimize Optional chains away. Then I measured it.
# TODO: uncomment both lines once the thumbnail is in blog/thumbnails
# image: ./thumbnails/2026-12-25-optional-is-not-free-but-it-is-getting-there.png
# thumbnail: 2026-12-25-optional-is-not-free-but-it-is-getting-there.png
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

Last year I told you the JVM could not optimize `Optional` chains away. This year I measured it, and now I owe you a correction.

{/* truncate */}

## Too Long; Not Reading?

Afraid of numbers? Or is your brain too rotten from all those short videos? I got you covered (everyone needs this sometimes, me included).

Here is the [GitHub Repository](https://github.com/vulinh64/optional-ea) (complete with some silly commit messages I made while frantically editing the source code). Read its `README.md`, and you are done.

The even shorter version, going by my tests:

* **Today (JDK 25):** one `Optional` chain costs a few nanoseconds and at most about 50 bytes more than null checks.

* **Tomorrow (JDK 28 with `--enable-preview`):** the extra memory is gone, and so is nearly all of the extra time.

* **Either way:** the order of your checks can matter far more than how you write them.

* Still afraid of the cost of `Optional`, because you are a true performance purist? In real life, most of the cost comes from I/O: database queries, third-party API calls, reading files, and so on. Those are usually measured in milliseconds, while `Optional` is measured in *nanoseconds*.

  > Think of `Optional` as the Earth, and I/O as the Sun. The Earth is big when you are standing on it, but the Sun is **MASSIVELY** bigger.

Still here? Good. The tech lead is back.

## The Tech Lead Returns

[Last time](./2026-12-22-write-good-code-and-jvm-god-will-bless-you.md), you defended your builders with JMH, and the PR got merged. Life was good. You got cocky.

So you opened another PR, this time replacing a pyramid of null checks with an `Optional` chain. A few minutes later:

> **Tech lead:** Fine, builders are free. But every `Optional` is an object. What about those?

You crack your knuckles, ready to type "*escape analysis*" again. Then another message arrives, with a rare smirk emoji from your normally stoic tech lead:

> **Tech lead:** Also, didn't you write this? 😏

Attached is a screenshot of [your own blog post](./2025-08-11-java-optional-usage.md#the-reality-check):

> *"performance tests show that JVMs consistently fail to optimize `Optional` chains away."*

Ouch. Hoisted by my own Markdown.

In my defense, I had a source. [That benchmark](https://pkolaczk.github.io/overhead-of-optional) is a good one, but it dates from 2021, ran on JDK 8 to an early build of 17, and summed a million numbers wrapped in `Optional<Long>`. I took one very tight loop and turned it into a law of nature.

<details>

<summary>Wait, isn't there an `OptionalLong` for that?</summary>

There is, and it wasn't part of that test. So I ran a [similar loop](https://github.com/vulinh64/optional-ea/tree/main/optional-ea-long) with it included. Time and memory per number:

| Returns | JDK 25 | JDK 28, preview OFF | JDK 28, preview ON |
| --- | --- | --- | --- |
| `long` | 0.31 ns, 0 B | 0.38 ns, 0 B | 0.38 ns, 0 B |
| `Long` or `null` | 1.63 ns, 12 B | 0.87 ns, 0 B | 0.38 ns, 0 B |
| `Optional<Long>` | 1.69 ns, 12 B | 0.87 ns, 0 B | 0.62 ns, 0 B |
| `OptionalLong` | **0.35 ns, 0 B** | **0.44 ns, 0 B** | **0.38 ns, 0 B** |

Look at the two middle rows on JDK 25: the same 12 bytes, with or without an `Optional`. The JVM removed the `Optional` just fine. What it couldn't remove was the **boxed `Long`** inside.

So for a plain number, use `OptionalLong` (or `OptionalInt`, or `OptionalDouble`).

That advice holds at least until value classes stop being a preview and become a production feature, probably under a new JEP (JEP 1024, maybe? I made that number up, but it would be a nice one). Even then, `OptionalLong` may keep a small lead, as the last column shows.

</details>

Also, it is almost 2027. More than five years have passed since that benchmark, and Java has been moving **FAST**. So don't blame me just because I got stuck on JDK 17 while JDK 28 is already in Rampdown Phase One (don't @ me).

So let's test something closer to what we write at work.

## The Contestants

An `Employee` has an `Address`, which has a `City`. Anything can be `null`, because of course it can. We check the name, age, address, city and postal code, then finally the email, and stop at the first failure.

<details>

<summary>What do these records look like?</summary>

```java
@Builder
public record Employee(String name, int age, Address address, String email) {}

@Builder
public record Address(String line1, String line2, City city) {}

@Builder
public record City(String name, String postalCode) {}
```

Yes, those are Lombok builders. The tech lead already approved them.

A few rules worth knowing: the age must be at least 18, the postal code must be six digits and not start with a zero, and `line2` isn't checked at all, because nobody ever fills it in properly.

The email check uses [JMail](https://github.com/RohanNagar/jmail) instead of a regex, because life is too short to argue with [RFC 5322](https://www.rfc-editor.org/info/rfc5322/) (even if it comes with dark mode).

And yes, I know: in real life, you would probably store an `addressId` and a `cityId` instead of nesting whole objects. That might simplify our work, or complicate it if you end up with [N+1 queries](./2026-06-15-how-to-n-plus-one-query.md), at which point nobody will be asking about your `Optional`s.

</details>

Same rules, same order, three styles:

<details>

<summary>Show me the code: null checks, one chain, and a chain per field</summary>

<Tabs>

<TabItem value="null-checks" label="Null Checks">

```java
if (employee == null
    || StringUtils.isEmpty(employee.name())
    || employee.age() < MIN_AGE) {
  return false;
}

Address address = employee.address();

if (address == null || StringUtils.isEmpty(address.line1())) {
  return false;
}

City city = address.city();

if (city == null || city.name() == null || !isValidPostalCode(city.postalCode())) {
  return false;
}

return JMail.isValid(employee.email());
```

The classic. Ugly, honest, allocates nothing by itself.

</TabItem>

<TabItem value="one-chain" label="One Chain">

```java
return Optional.ofNullable(employee)
    .filter(e -> StringUtils.isNotEmpty(e.name()))
    .filter(e -> e.age() >= MIN_AGE)
    .filter(e ->
        Optional.ofNullable(e.address())
            .filter(a -> StringUtils.isNotEmpty(a.line1()))
            .map(Address::city)
            .filter(c -> c.name() != null)
            .filter(c -> isValidPostalCode(c.postalCode()))
            .isPresent())
    .filter(e -> JMail.isValid(e.email()))
    .isPresent();
```

One chain for the employee, with a second one nested inside for the address.

</TabItem>

<TabItem value="per-field" label="A Chain per Field">

```java
return Optional.ofNullable(employee)
        .map(Employee::name)
        .filter(StringUtils::isNotEmpty)
        .isPresent()
    && Optional.ofNullable(employee)
        .map(Employee::age) // hello, boxing
        .filter(age -> age >= MIN_AGE)
        .isPresent()
    && Optional.ofNullable(employee)
        .map(Employee::address)
        .map(Address::line1)
        .filter(StringUtils::isNotEmpty)
        .isPresent()
    // ...and three more of these
    ;
```

Start from the root, every single time. You have seen this in real code. You may have *written* this in real code. I am not judging (I am).

</TabItem>

</Tabs>

</details>

They ran over three mixed lists of 4,096 employees each:

* **Mostly broken**: every combination of good and bad values, so most employees fail early.

* **One of each**: 24 named cases, in equal shares.

* **Mostly valid**: 90% are fine, which is hopefully what your production looks like.

## Round 1: JDK 25

:::info[In a nutshell]

`Optional` isn't free on JDK 25, but one chain costs only a few nanoseconds and a few dozen bytes. A new chain for every field costs more.

:::

Time and allocated memory per employee:

| List | Null checks | One chain | A chain per field |
| --- | --- | --- | --- |
| Mostly broken | 2.2 ns, 1 B | 4.2 ns, 20 B | 10.3 ns, 18 B |
| One of each | 42.7 ns, 128 B | 48.5 ns, 166 B | 52.7 ns, 232 B |
| Mostly valid | 118.2 ns, 440 B | 123.9 ns, 487 B | 134.2 ns, 592 B |

So the tech lead has a point. `Optional` is **not** free.

It is, however, *cheap*. One chain adds 2 to 6 ns and 19 to 47 bytes. A chain per field is worse, at 8 to 16 ns, and it is harder to read too, so you get to pay more for less.

And where do the other hundred-something nanoseconds come from? The email. A fully valid employee takes about 130 ns whichever style you pick, and nearly all of that is spent parsing one email address. The big byte counts are the parser's as well.

If a few nanoseconds of `Optional` worry you, wait until you hear about your database.

## Why Didn't It Vanish Like the Builder?

:::info[In a nutshell]

Escape analysis removes many `Optional`s, but not all. Most of the survivors on mixed data are there because of how `filter` works.

:::

Last time, escape analysis made the builder disappear completely. Here it did a lot of work, but not all of it.

To see `Optional` alone, take a list where everyone fails on the postal code, right before the email parser. Then turn escape analysis off:

| JDK 25, bad postal code | One chain | A chain per field |
| --- | --- | --- |
| `Optional`s in the source | 3 | 15 |
| Escape analysis OFF | 48 B | 240 B |
| Escape analysis ON | 16 B | 0 B |

At 16 bytes each, the "OFF" row matches the source exactly. Switch escape analysis on, and all 15 per-field `Optional`s evaporate, while one of the chain's three stubbornly survives.

The culprit is mostly `filter`. It returns either the same `Optional` or the shared empty one, and an object that might be one of two things is harder for C2 to erase.

I didn't want to leave that as a hunch, so I patched the JDK's own `Optional`. In one version, `filter` always creates a new `Optional`, so there is no "one of two things" anymore. Yes, the fix for too many objects is to create *more* objects. Here is the extra memory of one chain over null checks, on the mixed lists:

| JDK 25 | Original `Optional` | Patched `filter` |
| --- | --- | --- |
| Mostly broken | 19 B | 1 B |
| One of each | 39 B | 11 B |
| Mostly valid | 47 B | 15 B |

Most of the survivors are gone, and so is that stubborn 16 B one from the previous table. Giving `ofNullable` the same treatment (it also returns either the empty one or a new one) didn't help at all.

:::note

`filter` isn't the whole story, since a few bytes remain on two of the lists, and I haven't found out why. The script and the raw results are in the [JDK 25 project](https://github.com/vulinh64/optional-ea/tree/main/optional-ea-jdk25), next to the other benchmarks.

Also, please don't patch your JDK in production. This was for science.

:::

So my old claim was too strong. The JVM doesn't *consistently fail* to remove `Optional`s. It removes many of them, just not reliably.

<details>

<summary>What about all those lambdas?</summary>

They are basically off the hook. Look at the "OFF" row again: 48 B and 240 B are exactly the `Optional`s, with nothing left over for the lambdas. And in the hot loop, C2 inlined every lambda in the chain, so there wasn't even a real call left.

They are this cheap because none of them captures anything. `e -> e.age() >= MIN_AGE` only needs its argument and a constant, so the JVM creates it once and keeps reusing it.

But what if the minimum age were a method parameter instead? Then the lambda would have to carry it around, which means a new object each time that line runs. I tested that too, with a shorter chain where every employee passes:

| JDK 25 | Constant | Captured parameter |
| --- | --- | --- |
| Normal | 1.35 ns, 0 B | 1.45 ns, 0 B |
| Escape analysis OFF | 2.80 ns, 16 B | 4.29 ns, 32 B |
| `filter` not inlined | 5.51 ns, 16 B | 6.43 ns, 32 B |

The extra 16 bytes are the lambda. Normally, escape analysis comes to the rescue again and makes it vanish. But when C2 can't inline `filter` (I had to forbid it by hand), the lambda is back on the bill.

</details>

## Round 2: JDK 28 and the Magic Flag

:::info[In a nutshell]

With `--enable-preview` on JDK 28, `Optional` becomes a value class. The extra memory disappears, and so does nearly all of the extra time.

:::

Now for the fun part. [JEP 401](https://openjdk.org/jeps/401), *Value Classes and Objects*, is a preview feature in the JDK 28 early-access build I used. It lets a class give up its **identity**: two value objects with the same contents are simply the same thing, just as one `5` is no different from another `5`.

Without an identity to protect, the JVM no longer always has to prove that an `Optional` never escapes before it can take it apart. It can just carry the value inside.

And `Optional` is one of the JDK classes that make the switch, as long as you pass `--enable-preview`. That makes for a very clean experiment: same JDK, same jar, and **one flag** of difference.

Extra cost compared with null checks:

| List | Style | Preview OFF | Preview ON |
| --- | --- | --- | --- |
| Mostly broken | One chain | +2.0 ns, +19 B | **+0.2 ns, 0 B** |
| | A chain per field | +8.4 ns, +22 B | **+0.3 ns, 0 B** |
| One of each | One chain | +5.8 ns, +39 B | **≈ 0 ns, 0 B** |
| | A chain per field | +7.5 ns, +119 B | **≈ 0 ns, 0 B** |
| Mostly valid | One chain | +3.9 ns, +47 B | **≈ 0 ns, 0 B** |
| | A chain per field | +8.1 ns, +168 B | **≈ 0 ns, 0 B** |

Every extra byte, gone. Even the chain-per-field monstrosity got forgiven.

On the bad postal code list, it didn't even lean on escape analysis. With that turned off, switching preview on still took a chain per field from 240 B to **0 B**, and from 23.4 ns to 3.9 ns.

:::warning

Upgrading to JDK 28 alone gives you none of this. Without `--enable-preview`, `Optional` is the same old class with the same old cost. And preview features can still change, so maybe don't sneak that flag into production on a Friday.

:::

<details>

<summary>So preview mode is a free lunch?</summary>

Not quite. On the bad postal code list, preview mode made **all three** styles 0.4 to 1.0 ns slower, including plain null checks, which don't contain a single `Optional`. So it isn't the cost of `Optional`, but it is a cost. Maybe this early-access build just isn't fully tuned yet. I will be back with the stable GA build in March 2027 to find out.

</details>

<details>

<summary>What if everything becomes a value record?</summary>

Naturally, I got greedy and turned `Employee`, `Address` and `City` into `value record`s too.

Validation didn't get consistently faster. Allocation didn't change, because the validators only read employees that already exist, so there was nothing left to save. One case even got slower: a chain per field on the mostly broken list went from 2.6 to 4.6 ns. Again, maybe it's just the early-access build. See you in March 2027!

What did change is the memory layout. An employee with its address and city went from three objects totaling 64 bytes to **one object of 48 bytes**. That could pay off with huge lists that don't fit in the CPU cache, or when creating lots of short-lived objects, but I haven't tested either.

</details>

## Plot Twist: The Real Villain Was the Order

:::info[In a nutshell]

On a list full of bad addresses, running the expensive check too early cost about ten times more than using `Optional` did.

:::

You may have noticed that my "one chain" has another chain nested inside, which is not exactly poetry. There is a prettier version: check everything on the employee first, *then* move on to the address.

```java
return Optional.ofNullable(employee)
    .filter(e -> StringUtils.isNotEmpty(e.name()))
    .filter(e -> e.age() >= MIN_AGE)
    .filter(e -> JMail.isValid(e.email())) // moved up here
    .map(Employee::address)
    .filter(a -> StringUtils.isNotEmpty(a.line1()))
    .map(Address::city)
    .filter(c -> c.name() != null)
    .filter(c -> isValidPostalCode(c.postalCode()))
    .isPresent();
```

Flat. Elegant. Reads like a story. And on the "one of each" list, on JDK 25:

| Order | Null checks | `Optional` |
| --- | --- | --- |
| Email last | 42.7 ns | 48.5 ns |
| Email before address | 104.7 ns | 111.0 ns |

Look at the null checks column. No `Optional` anywhere, and the time more than doubled, because employees with a broken address now get their email parsed before being rejected.

Read it diagonally and it gets better: the `Optional` chain in the *right* order is more than twice as fast as the null checks in the *wrong* order.

We spent all this time arguing about 6 ns, while 62 ns walked out the front door.

To be fair, this depends on your data. When 90% of employees were valid, the same move cost null checks only about 7 ns, since nearly everybody reaches the email anyway. If your data is mostly clean, take the pretty version and enjoy it.

:::note

The flat chain also loses its extra memory with preview on, but it isn't quite free in time: about 3% slower than null checks on this list.

:::

## Takeaways

* **Write whichever is easier to read.** In ordinary business code, one `Optional` chain won't be your bottleneck.

* **Don't start a new chain for every field.** It is slower today, and it was never pretty.

* **Put cheap checks first and expensive ones last.** This one works on every JDK, with no flags.

* **In a very hot loop that does little else, keep the null checks.** At least until value classes are out of preview.

The fine print: this was one laptop (Intel Core 5 120U), Temurin 25.0.5.1 and JDK 28 early-access build 29, so trust the comparisons more than the exact numbers. Every `Optional` here was created and used within one validator. Store one in a field, or pass it around through generic code, and the results may differ. When in doubt, measure.

You paste the link. The tech lead reads it for a while.

> **Tech lead:** So your old post was wrong.

You type back:

> **You:** It was *optionally* correct.

The PR gets merged. The email check stays last.
