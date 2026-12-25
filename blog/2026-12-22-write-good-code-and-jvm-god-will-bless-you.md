---
slug: write-good-code-and-jvm-god-will-bless-you
title: Write Good Code and JVM God Will Bless You
authors: [ vulinh64 ]
tags: [ java, good coding ]
description: Focusing on writing good readable code first!
image: ./thumbnails/2026-12-22-write-good-code-and-jvm-god-will-bless-you.png
---

Sometimes, you shouldn't try to make your code "optimized" at the cost of your readability!

{/* truncate */}

## Too Long; Not Reading?

Then go to this [GitHub Repository](https://github.com/vulinh64/builder-ea) and read its `README.md` file, and you are done.

Still want to go deeper down the rabbit hole? Then press on!

## The Frown

Picture this. You’re refactoring a codebase, coffee in hand, feeling good about life. Then you meet this:

```java
var order = new Order(
    id, customerId, "VN", "VND", null, null,
    true, false, 0, 3, createdAt, createdAt);
```

**TWELVE** parameters! **TWELVE!***

You frown.

Which `null` is the coupon?

What is `true`?

Is that `3` a quantity, a retry count, or somebody’s lucky number?

Swap two arguments of different types and the compiler *usually* yells at you (unless one of them is a `null`, or an `int` that happily widens into a `long`). Swap two of the same type, and it says nothing at all, which is much worse. Production will tell you later, probably when you are on vacation.

> Sure, your IDE might show you the parameter names and types. But good luck to your tech lead, who has to review it on Bitbucket, or in VS Code if he is afraid of IntelliJ eating his precious RAM alive.

## Builders to the Rescue

You check the `pom.xml` (or `build.gradle`, if you want to embrace the power of cached builds somehow). Lombok is there. Of course it is (if it isn’t, you may want to question the nature of your project).

And even without Lombok, nothing stops you from writing a builder by hand. It’s a few setters that return `this`, not rocket surgery.

So why do people still write constructor calls that read like a phone number? Why not a builder, or at least a factory method with a name that means something?

You don’t know. You honestly don’t care, and just shrug, muttering something like "*legacy codebase, don’t ask, don’t elaborate*" before resuming your work.

You slap `@Builder` on it (or `@SuperBuilder` if there’s inheritance involved, which [as of Lombok 1.18.48](https://projectlombok.org/changelog) has graduated from `experimental` to the main package), and behold:

```java
var order = Order.builder()
    .id(id)
    .customerId(customerId)
    .country("VN")
    .currency("VND")
    .giftWrap(true)
    .maxRetries(3)
    // ...you get the idea
    // this is much easier to reason with
    .build(); // don't forget this finisher!
```

Every value has a name. You could read this on a gloomy day, during an incident, and one day you will. You open the PR, tag the tech lead, and lean back like a person who has done a good deed.

## Enter the Tech Lead ~~Passive-aggressive Review Comments~~

A few minutes later, a Slack message:

> **Tech lead:** Why do we need all these builders?

You smile and type:

> **You:** Readability. And I’m not going to build an object with 12 parameters through a constructor, or through `new` followed by a parade of setters.

:::note

One honest footnote: a builder won’t complain at compile time if you forget a field. So validate the required ones in the constructor (a record’s compact constructor works well).

:::

The tech lead frowns. You can hear it through Slack.

> **Tech lead:** And what about the extra object allocation for every builder?

You smile again. You could deliver a lecture on **escape analysis**: when HotSpot’s C2 compiler can prove an object never leaves the compiled method, it can skip allocating it and just keep the fields as local values. A builder that is created, filled and thrown away on the spot is a textbook candidate.

But talk is cheap. You summon the unsung hero, **JMH**, and paste a link: [github.com/vulinh64/builder-ea](https://github.com/vulinh64/builder-ea).

:::info

The name is older than your favorite framework. Goldberg and Park coined it around 1990, and in 1992 Park and Goldberg used it to work out [which parts of a list could safely live on the stack](https://dl.acm.org/doi/10.1145/143095.143125). In 1999, Choi and friends brought it to Java in [*Escape Analysis for Java*](https://dl.acm.org/doi/pdf/10.1145/320384.320386), aiming at cheaper allocation and less locking. HotSpot has had it [on by default since Java 6u23](https://docs.oracle.com/javase/8/docs/technotes/guides/vm/performance-enhancements-7.html), released in 2010, so over fifteen years as of this post. So your builder has been getting quietly deleted for a long time, and it never even said goodbye.

:::

## Show Me the Numbers

The contestants: `new A(x, y, z)` against `A.builder().x(x).y(y).z(z).build()`, on a record with three fields. The scoreboard is JMH’s `-prof gc`, which reports bytes allocated per call. Timing can only hint; bytes confess.

### Round 1: plain `int`

| Scenario | Constructor | Builder |
| --- | --- | --- |
| Object stays in the method | ≈ 0 B, 0.60 ns | ≈ 0 B, 0.63 ns |
| Record is returned | 24 B, 2.84 ns | 24 B, 3.12 ns |
| Stays in the method, escape analysis OFF | 24 B, 3.33 ns | 48 B, 6.59 ns |

The builder vanished. When the record is returned, you pay for the record and nothing else, and the time gap is within the error bars. The last row is the control group: turn escape analysis off and the builder suddenly shows up on the bill. So yes, the JVM really was doing the work.

### Round 2: boxed `Integer`, outside the cache

“Fine,” says the imaginary skeptic, “but real code has objects inside objects.” So now every call boxes three fresh `Integer`s.

| Scenario | Constructor | Builder |
| --- | --- | --- |
| Object stays in the method | ≈ 0 B, 1.40 ns | ≈ 0 B, 1.70 ns |
| Record is returned | 72 B, 7.28 ns | 72 B, 7.09 ns |

Five objects (three `Integer`s, a builder, a record) and, when nothing escapes, all five evaporate. The villain here is boxing, not the builder (7.28 ns is from a rerun; the first run was too noisy).

### Round 3: cached and uncached values, mixed

Sometimes `Integer.valueOf` returns a cached object and sometimes a new one, which is a classic way to confuse escape analysis. JDK 25 was not confused, thanks to a newer C2 optimization called `ReduceAllocationMerges`. Switch it off (or run on JDK 21, which doesn’t have it) and some `Integer`s come back. The builder and the record stay gone either way.

| Scenario | Constructor | Builder |
| --- | --- | --- |
| Object stays in the method | ≈ 0 B, 3.19 ns | ≈ 0 B, 2.96 ns |
| Record is returned | 48 B, 6.98 ns | 48 B, 6.45 ns |

*Setup: Temurin JDK 25.0.5.1, Lombok 1.18.48, JMH 1.37, on an Intel Core 5 120U laptop. Your nanoseconds will differ.*

## Takeaways

* Once C2 has compiled your hot code, a simple builder adds **no allocation** and little or no time.

* Choose based on readability. With lots of fields, that usually means the builder.

* Validate required fields, because the builder won’t remind you.

The fine print, before someone quotes you in a design review: these tests used three fields, not twelve. The builder can be allocated for real if it escapes, if C2 doesn’t inline the calls, if it’s filled across branches or loops, or if the code isn’t hot enough to reach C2. The repo lists those limits but doesn’t test them. When in doubt, measure.

You nod. Your tech lead nods. The PR gets merged.

Write good code, and the JVM God will bless you.