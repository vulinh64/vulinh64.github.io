---
slug: jvm-god-will-not-bless-your-string-concatenation
title: JVM God Will Not Bless Your String Concatenation
authors: [ vulinh64 ]
tags: [ java, jdk25, string, good coding ]
description: I hoped the JVM would rescue a naive String concatenation in a loop. JMH had other plans, even on JDK 25.
image: ./thumbnails/2026-12-27-jvm-god-will-not-bless-your-string-concatenation.png
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import {CJK} from '@site/src/components/CJK/cjk.tsx';
import {QuestionAnswerBox, Question, Answer} from '@site/src/components/QuestionAnswerBox';

The JVM forgave your builders. It mostly forgave your `Optional`s. Surely it can forgive one little `+=` in a loop?

{/* truncate */}

## Too Long; Not Reading?

Here is the [GitHub Repository](https://github.com/vulinh64/string-concat-jmh). Read its `README.md`, and you are done.

The even shorter version. Try to guess before you peek:

<QuestionAnswerBox>
<Question>Is `+` in a loop really that bad on JDK 25?</Question>
<Answer>
For a handful of words, it gets away with it. After that, it goes downhill very fast: joining 10,000 words took 37 ms and allocated 452 MB, all for a 90 kB string. `StringBuilder` took 0.2 ms.

To put that in perspective, 452 MB (nearly all of it garbage a moment later) is almost as much memory as the average Spring Boot app at your company uses at startup. The difference is that the Spring Boot app serves a good purpose.
</Answer>
</QuestionAnswerBox>

<QuestionAnswerBox>
<Question>Why can't the JVM just optimize it away?</Question>
<Answer>
The JVM can delete objects nobody needs. Here, every step really needs the string from the step before.
</Answer>
</QuestionAnswerBox>

<QuestionAnswerBox>
<Question>Should I replace every `+` in my code base, then?</Question>
<Answer>
No. Outside a loop, `+` is fine. Leave your `"Hello, " + name` alone.
</Answer>
</QuestionAnswerBox>

<QuestionAnswerBox>
<Question>What should I use instead?</Question>
<Answer>
To join with a separator, use `String.join`, `Collectors.joining` or `StringJoiner`. For anything more complicated, use one `StringBuilder`, created outside the loop.
</Answer>
</QuestionAnswerBox>

<QuestionAnswerBox>
<Question>What about `StringBuffer`?</Question>
<Answer>
It gives you nothing here, and sometimes it is much slower.
</Answer>
</QuestionAnswerBox>

Still here? Good. We have a crime scene to visit.

## The Crime Scene

The tech lead has a new assignment for you: refactor some of the most horrifying, most broken code in the company's legacy system. You know the kind. Nobody touches it, nobody understands it, and somehow it prints the invoices.

You come prepared. SonarQube is scanning on one side, a few AI agents are scouring the code base on the other, and occasionally the two butt heads:

> **SonarQube:** Use a StringBuilder instead. (`java:S1643`)
>
> **AI agent:** Modern JVMs optimize string concatenation. This is likely a false positive.
>
> **SonarQube:** Use a StringBuilder instead. (`java:S1643`)

:::info

That is a real rule, and its real message: [S1643](https://github.com/SonarSource/sonar-java/blob/master/sonar-java-plugin/src/main/resources/org/sonar/l10n/java/rules/java/S1643.html), "*Strings should not be concatenated using '+' in a loop*". SonarQube files it as a **Minor** code smell, with an estimated fix time of 10 minutes. Keep that word "Minor" in mind.

:::

You open the file to see what the fuss is about, and there it is. The most damning coding crime of them all:

```java
String result = "";

for (String part : parts) {
  result += "," + part;
}

return result.substring(1); // chef's kiss
```

Naive string concatenation. In a `for` loop. In production.

(Yes, it also blows up on an empty list. One crime at a time.)

You run `git blame`. The "senior" dev who wrote it has since left to form his own startup somewhere, so you can't get a word out of him. No comment, no ticket, just a commit message saying `fix`.

So it is up to you.

## But Wait, Isn't the JVM Smart?

Your fingers are already typing `new StringBuilder()`, but then you hesitate. You have been burned before.

You once worried about builders, and [the JVM made them vanish](./2026-12-22-write-good-code-and-jvm-god-will-bless-you.md). Then you worried about `Optional`, and [that was mostly fine too](./2026-12-25-optional-is-not-free-but-it-is-getting-there.md). And you do remember reading somewhere that "*the compiler turns `+` into a `StringBuilder` anyway*".

So maybe the AI agent has a point. Maybe the senior dev knew something you don't. Maybe naive concatenation gets away with it in 2026.

Then you remember what [Jose Paumard](https://dev.java/community/javaone-2026/speakers/jose-paumard), Java Developer Advocate at Oracle, often says in his videos:

> *"Well, you know the drill, right? When it comes to performance, there is only one principle to follow. Measure, don't guess!"*
>
> From [JEP Café #21](https://www.youtube.com/watch?v=kuzjX_efuDs), at [9:22](https://www.youtube.com/watch?v=kuzjX_efuDs&t=562s), with the same advice again at [30:14](https://www.youtube.com/watch?v=kuzjX_efuDs&t=1814s)

For once, this is the spirit you are going to embrace. Talk is cheap, and numbers don't lie (and neither do AWS bills).

There is only one way to settle this. You fire up JMH.

## The Suspects

Same job for everyone: join a list of words with a comma.

<Tabs>

<TabItem value="naive" label="Naive +">

```java
String result = parts.getFirst();

for (int i = 1; i < parts.size(); i++) {
  result = result + SEPARATOR + parts.get(i);
}

return result;
```

The accused, cleaned up a little for a fair trial.

</TabItem>

<TabItem value="string-builder" label="StringBuilder">

```java
StringBuilder result = new StringBuilder();
result.append(parts.getFirst());

for (int i = 1; i < parts.size(); i++) {
  result.append(SEPARATOR).append(parts.get(i));
}

return result.toString();
```

What SonarQube keeps yelling about. Default capacity, because that is how most of us write it.

</TabItem>

<TabItem value="string-buffer" label="StringBuffer">

```java
StringBuffer result = new StringBuffer();
result.append(parts.getFirst());

for (int i = 1; i < parts.size(); i++) {
  result.append(SEPARATOR).append(parts.get(i));
}

return result.toString();
```

`StringBuilder`'s grandfather, with `synchronized` methods. If your code base is old enough, you have one of these.

</TabItem>

<TabItem value="string-joiner" label="StringJoiner">

```java
StringJoiner result = new StringJoiner(SEPARATOR);

for (int i = 0; i < parts.size(); i++) {
  result.add(parts.get(i));
}

return result.toString();
```

Handles the separator for you, and the empty list too.

</TabItem>

</Tabs>

The words are random lowercase letters, 4 to 12 long, and the same on every run.

## The Verdict

Time per whole join, on JDK 25:

<details>

<summary>Show me the magic numbers</summary>

| Words | Naive `+` | `StringBuilder` | `StringBuffer` | `StringJoiner` | Naive vs. `StringBuilder` |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 116 ns | 92.5 ns | 95.5 ns | **83.6 ns** | 1.25× |
| 100 | 3.63 µs | 0.73 µs | **0.71 µs** | 0.85 µs | 5× |
| 1,000 | 320 µs | 7.44 µs | **7.37 µs** | 13.7 µs | 43× |
| 10,000 | **37,205 µs** | 202 µs | 202 µs | 244 µs | **184×** |

</details>

You stare at the last row. You check the units. You check them again.

**184 times slower.** On JDK 25, the latest LTS, with three decades of JVM wizardry behind it.

Now the memory allocated per join:

<details>

<summary>Show me the magic numbers, memory edition</summary>

| Words | Naive `+` | `StringBuilder` | `StringBuffer` | `StringJoiner` |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 840 B | 464 B | 464 B | **256 B** |
| 100 | 49.7 kB | 3.3 kB | 3.3 kB | **2.0 kB** |
| 1,000 | 4.6 MB | 27.7 kB | 27.7 kB | **17.4 kB** |
| 10,000 | **452 MB** | 386 kB | 386 kB | **222 kB** |

</details>

Almost half a gigabyte of garbage, to produce a string of 90 kB. That is about 5,000 times the size of the answer.

Last time, I told you not to worry about nanoseconds, because I/O takes milliseconds. Well, this loop takes **37 milliseconds**. Congratulations to the senior dev: he wrote a `for` loop that competes with a database query.

And it isn't just my laptop. The [description of S1643](https://github.com/SonarSource/sonar-java/blob/master/sonar-java-plugin/src/main/resources/org/sonar/l10n/java/rules/java/S1643.html) comes with a JMH benchmark of its own, on Temurin 21: 10,000 appends took about 40 ms with `+`, and 93 µs with a `StringBuilder`. So much for "Minor".

To be fair to the senior dev, look at the first row again. With 10 words, the difference is about 23 ns, and nobody will ever notice. That is exactly how this code survived: it was fine on his machine, with his three test records.

## Why Didn't the JVM Save Us?

A `String` [never visibly changes](./2026-08-15-string-immutability-hiccups.md), so you can't append to one. Each `+` has to create a new string and copy everything into it:

```text
"apple"
"apple,banana"                  // copies "apple" again
"apple,banana,cherry"           // copies "apple,banana" again
"apple,banana,cherry,durian"    // you see where this is going
```

The longer the result gets, the more each step copies. Ten times more words means about a *hundred* times more copying. That is your textbook *O(n²)*, live in production.

A temporary builder is different. Nobody needs the builder itself, only the values inside it, so escape analysis can take it apart. But in our loop, the next step reads the whole previous string, character by character.

I didn't want to leave that as a hunch either, so I did the math. Suppose the JVM saves us nothing, and really builds every single intermediate string. Each one costs 24 bytes for the `String`, plus 16 bytes and the text itself for its array, rounded up to a multiple of 8. Add them all up, and compare with what JMH measured:

| Words | If nothing is optimized away | Measured |
| ---: | ---: | ---: |
| 10 | 840 B | 840 B |
| 100 | 49,696 B | 49,696 B |
| 1,000 | 4,619,848 B | 4,619,850 B |
| 10,000 | 452,009,784 B | 452,010,044 B |

It matches almost to the byte. The JVM God looked at this loop, and did not lift a finger.

<details>

<summary>But doesn't the compiler turn `+` into a `StringBuilder`?</summary>

It did, up to Java 8. The catch is *where* it put the builder. Compile that loop for Java 8, and the bytecode does this:

```java
for (String part : parts) {
  // a brand-new builder, every single time
  result = new StringBuilder().append(result).append(",").append(part).toString();
}
```

The builder is created **inside** the loop, so everything still gets copied on each step. You wanted one builder for the whole loop, and you got one builder per word.

Since Java 9, thanks to [JEP 280](https://openjdk.org/jeps/280), `javac` emits an `invokedynamic` call instead, and the JDK picks the strategy at runtime. It is good at making *one* concatenation fast. It still runs once per step, and knows nothing about your loop.

And if you wonder whether `result += "," + part` is any different from `result = result + "," + part`: I compiled both with JDK 25, and the bytecode is the same.

</details>

<details>

<summary>But Valhalla will save us, right? (Valhalla when?)</summary>

You have heard the hype. [Last time](./2026-12-25-optional-is-not-free-but-it-is-getting-there.md#round-2-jdk-28-and-the-magic-flag), one preview flag made the cost of `Optional` nearly disappear. Surely `String` is next?

Nope. All fields of a value class must be `final`, and `String` has two that aren't: `hash` and `hashIsZero`, which are [filled in lazily](./2026-08-15-string-immutability-hiccups.md#problem-one-the-mutable-hash-field). In the JDK 28 early-access build, `Optional` becomes a value class with `--enable-preview`, and `String` doesn't.

And even if it did, that would only help with the small `String` object on the outside. The text lives in an internal array, and arrays are still ordinary objects. Each step would still have to create a bigger one and copy everything into it, and that copying is the expensive part.

</details>

## So Is `+` Evil Now?

No! Please don't go and replace every `+` in the code base. This is perfectly fine:

```java
var message = "Hello, " + name + ", you have " + count + " new messages";
```

It is one expression, so the result is built once. Turning it into a `StringBuilder` only makes it harder to read, and your tech lead will rightfully ask why.

The crime isn't the `+`. The crime is feeding the result back into the next `+`, over and over:

* `result += something` in a loop: **guilty**.

* `log.append(a + b)` in a loop: a small extra string each time, but it doesn't snowball.

* `a + b + c` on its own: **innocent**, free to go.

In real-life projects, you rarely have to remember any of this. Write that `+` in a `for` loop, and IntelliJ will scream at you: "*String concatenation '+' in loop*". If you have the SonarQube plugin installed, it will say the same: "*Use a StringBuilder instead.*"

Think of them as your parents. They might make you feel patronized, but they are right.

## What About `StringBuffer`?

Your legacy system probably has a few of those too. With plain ASCII text, `StringBuffer` was as fast as `StringBuilder`: within 3%, in both directions. If you find one, there is no need to wake up the on-call engineer.

To be fair, its original mission was a noble one. `StringBuffer` assumes that several threads may modify it at the same time, so its methods are `synchronized` to keep its internal state from being corrupted.

But look at how we build strings today: almost always in a local variable, in a single thread, from start to finish. It is rare to see several threads working on the same string together. So all that [locking](./2026-01-02-what-is-synchronized.md) protects it from nobody, and there is no reason to write a new one. Besides, a nastier surprise is waiting once your text stops being ASCII.

## What If You Tell `StringBuilder` the Size?

A `StringBuilder` starts small, and copies its text into a bigger array whenever it runs out of room. If you know the final size, you can skip all that: `new StringBuilder(capacity)`.

So I gave it the exact size. Adding up the lengths first is part of the measured time, since your real code would have to do it too:

| Words | Default capacity | Exact capacity |
| ---: | ---: | ---: |
| 10 | 93.4 ns, 464 B | **69.6 ns, 232 B** |
| 100 | 726 ns, 3.3 kB | **665 ns, 1.9 kB** |
| 1,000 | 7.65 µs, 27.7 kB | 8.00 µs, **18.2 kB** |
| 10,000 | 204 µs, 386 kB | 194 µs, **181 kB** |

It always saves memory, from a third to about half. Time is another story: 25% faster at 10 words, 8% at 100, and nothing I would bet on after that, because the difference is no bigger than the one between two JVM runs.

If you already know the size, pass it in. If you have to write a second loop to find out, it is probably not worth the extra code.

## What If the Server Is Busy?

Your server doesn't handle one request at a time, so I also ran the ASCII test with two threads, each building its own string:

| Words | Naive `+`, 1 thread | Naive `+`, 2 threads | `StringBuilder`, 1 thread | `StringBuilder`, 2 threads |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 116 ns | 142 ns | 92.5 ns | 113 ns |
| 100 | 3.63 µs | 5.58 µs | 0.73 µs | 0.86 µs |
| 1,000 | 320 µs | 521 µs | 7.44 µs | 8.38 µs |
| 10,000 | 37.2 ms | **52.4 ms** | 202 µs | 214 µs |

Everybody slows down a little, but naive `+` suffers the most. At 10,000 words, it takes 41% longer than it did alone, against 6% for `StringBuilder`, and the gap grows from 184 times to **245 times**. `StringBuffer` still keeps up with `StringBuilder`, within about 4%.

## Round 2: 日本語 and 🎉

> <CJK>日本語</CJK> is pronounced *nihon-go*, and means "Japanese language".

Not everybody writes in English. A Java `char` is 2 bytes wide, but since Java 9, `String` has a trick called [compact strings](https://openjdk.org/jeps/254): if every character fits in Latin-1 (plain English text does), it stores the text using only 1 byte for each. A single Japanese character or emoji is enough to lose that discount, and the *whole* string goes back to 2 bytes for each `char`.

So I ran everything again, with pieces of the preamble of the Constitution of Japan, sprinkled with emoji (surely what its authors had in mind). The strings are exactly as long as before (the same `length()`), but their text takes twice the memory:

<details>

<summary>Show me the magic numbers, <CJK>日本語</CJK> edition</summary>

| Words | Naive `+` | `StringBuilder` | `StringBuffer` | `StringJoiner` |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 181 ns | 151 ns | 409 ns | **99 ns** |
| 100 | 7.48 µs | 1.16 µs | 1.1 or 4.0 µs (!) | **1.06 µs** |
| 1,000 | 643 µs | **11.1 µs** | 11.9 µs | 11.8 µs |
| 10,000 | **77,129 µs** | 252 µs | 258 µs | **220 µs** |

</details>

* **Naive `+` got twice as bad** from 100 words up. Nearly all it does is copy text, and now there is twice as much of it: 77 ms and 904 MB for 10,000 words.

* **`StringBuffer` got weird.** At 10 words, it was 2.7 times slower than `StringBuilder`. At 100 words, it depended on the JVM run: five out of eight took about 1.1 µs, and the other three about 4.0 µs. My guess is that the JIT compiles it differently from run to run, but I haven't confirmed it.

* **`StringJoiner` looks better here** than it did with ASCII: clearly the fastest at 10 and 10,000 words, and about level with `StringBuilder` in between.

## Closing the Case

So what goes into the PR? The original code joins words with a comma, and the JDK has had a method for that since Java 8:

```java
return String.join(",", parts);
```

One line. No loop, no `substring(1)`, and it doesn't blow up on an empty list. If you are already in a stream, use `Collectors.joining(",")`.

Is the pretty version also fast? I measured that too:

<details>

<summary>Show me the magic numbers, one-liner edition</summary>

| Text | Words | `StringBuilder` | `StringJoiner` | `String.join` | `Collectors.joining` |
| --- | ---: | ---: | ---: | ---: | ---: |
| ASCII | 10 | 93.4 ns | **84.0 ns** | 120 ns | 180 ns |
| | 100 | **0.73 µs** | 0.86 µs | 1.14 µs | 1.53 µs |
| | 1,000 | **7.65 µs** | 13.6 µs | 11.8 µs | 15.1 µs |
| | 10,000 | **204 µs** | 242 µs | 220 µs | 258 µs |
| Japanese and emoji | 10 | 155 ns | 101 ns | **98.1 ns** | 155 ns |
| | 100 | 1.08 µs | 1.00 µs | **0.86 µs** | 1.37 µs |
| | 1,000 | 11.4 µs | 11.9 µs | **10.2 µs** | 13.3 µs |
| | 10,000 | 253 µs | 230 µs | **215 µs** | 240 µs |

</details>

With ASCII, `StringBuilder` beats `String.join` by 8% to 56%. With Japanese and emoji, `String.join` wins at every size (at 10 words, only just). `Collectors.joining` is usually the slowest of the four, at up to about twice the time of `StringBuilder`.

And yes, with 10 ASCII words, both one-liners are slower than the naive `+` we came here to arrest: 120 and 180 ns, against 116 ns. But that is a few dozen nanoseconds, and they stay in the microseconds when the list grows, while naive `+` heads for the milliseconds. All three joining options also allocate less than a default `StringBuilder` in nearly every case.

:::note

These numbers are for JDK 25 only. `String.join` looks the same from the outside, but it has been rewritten along the way:

* **JDK 8:** it is a `StringJoiner`, which is a `StringBuilder` in a trench coat.

* **JDK 9 to 16:** still a `StringJoiner`, but that one now collects the pieces in an array, and copies them all into a `char[]` at the end.

* **JDK 17 and later ([JDK-8265237](https://bugs.openjdk.org/browse/JDK-8265237)):** it adds up the lengths first, then copies everything straight into one `byte[]` of exactly the right size. `StringJoiner` uses the same code, through an internal back door called `JavaLangAccess` (the `JLA` you will see in its source).

I read the source code for this, but didn't benchmark the older versions, so don't expect the same gaps there. The advice doesn't change, though: none of them copies the whole result again for every word.

:::

So write the one-liner, and save the hand-made `StringBuilder` for a join that a profiler has actually complained about.

If your loop does more than joining, such as conditions, nested loops or different separators, use one `StringBuilder`, created **outside** the loop.

## Takeaways

* **Don't grow a `String` with `+` in a loop.** Not on JDK 8, and not on JDK 25 either.

* **Do use `+` for a single expression.** It is readable, and it is fast.

* **Let the JDK do the joining** when there is a separator.

* **Leave `StringBuffer` in the museum.**

* **The JVM can remove waste, but it won't fix your algorithm.** Builders and `Optional`s are small, constant costs. This one grows with your data.

:::note[The fine print]

This was one laptop (Intel Core 5 120U) running Temurin 25.0.5.1, so trust the comparisons more than the exact numbers. The preset capacity, `String.join`, `Collectors.joining` and two-thread numbers come from [later runs](https://github.com/vulinh64/string-concat-jmh/tree/main/results) on the same machine. I reran `StringBuilder` and `StringJoiner` next to the first three, and they landed within 7% of the original results, which is why their numbers differ slightly between tables. When in doubt, [measure](https://github.com/vulinh64/string-concat-jmh).

:::

You open the PR: one line added, seven lines removed. SonarQube goes quiet. The AI agent says "*You're absolutely right!*", as if it had been on your side all along.

> **Tech lead:** Nice. How bad was it?
>
> **You:** 184 times.
>
> **Tech lead:** ...184 times *what*?

You send the link. For a while, nobody types anything.

Somewhere out there, a startup is wondering why its invoices take so long to print.