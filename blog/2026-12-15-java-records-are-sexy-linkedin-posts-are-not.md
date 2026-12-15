---
slug: java-records-are-sexy-linkedin-posts-are-not
title: Java Records Are Sexy, LinkedIn Posts Are Not
authors: [ vulinh64 ]
tags: [ java ]
description: Stop reading those LinkedIn posts and get your stuff together
image: ./thumbnails/2026-12-15-java-records-are-sexy-linkedin-posts-are-not.png
thumbnail: 2026-12-15-java-records-are-sexy-linkedin-posts-are-not.png
---

Java Records are cool. But not because LinkedIn said so.

{/* truncate */}

You've seen the posts.

Some guy with a headshot taken in front of a very blurry bookshelf writes: 

> *"Java records are the new norm. Many devs are still writing POJOs in 2026. Are you one of them? 👇"* 

Four hundred likes. Zero code samples. One mildly aggressive "Agree?" at the end.

Cool. Thanks. I feel pressured, but I am **NOT** convinced.

And honestly, that's the problem. Peer pressure doesn't migrate codebases.

Also, records aren't exactly the new kid on the block: they've been a standard feature since **Java 16** ([JEP 395](https://openjdk.org/jeps/395)), and most enterprises are now eyeing **Java 25**, the first LTS since 21. So if you're still on the fence, you've had *plenty* of time to think about it. Let's give you better reasons than a blurry bookshelf.

## First, Let's Get the Boring Argument Out of the Way

"*Records mean less boilerplate! Fewer lines of code!*"

Yes. True.

Also, **Lombok** has been handing you that for years. `@Value`, `@Data`, `@Getter`... the boilerplate argument alone is not going to make anyone rewrite their DTOs on a Friday afternoon.

So let's swipe that one away and talk about the *actual* reasons.

But first, the less glamorous part.

## When You Should **NOT** Use Records

Records are not a replacement for every class, and anyone telling you otherwise is farming likes. Leave them out of:

* **JPA entities.** Hibernate wants a no-arg constructor and mutable fields so it can proxy and lazy-load your entity. Records offer neither. It's not a bug, it's a personality clash.

* **Business classes with no internal state.** Your `PaymentService` doesn't carry data, it does stuff. A record is a *data carrier*. Don't put a record in charge of behavior and call it modern.

* **Classes with mutable state.** Rare, but perfectly legitimate. If the thing is *supposed* to change, don't fight it.

  * **Odd cases like lazy initialization.** The poster child is `String` itself, which computes its `hash` lazily and uses a `hashIsZero` flag to remember whether the real hash happens to be zero. Records are all-final, all-eager. If you need "compute on first use," a record isn't it.

  <details>
  
  <summary>What About Deferred Initialization?</summary>
  
  Java is working on a first-class answer here, `StableValue` in [JEP 502](https://openjdk.org/jeps/502) in JDK 25, since redesigned as `LazyConstant` in [JEP 526](https://openjdk.org/jeps/526) and still in preview, so wait for it to settle before betting your codebase on it.
  
  </details>

* **Anything that needs `extends`.** A record always extends `java.lang.Record`, and that slot is taken. Implementing interfaces? Absolutely fine, knock yourself out. Extending a class? Off limits.

## So, Where *Do* They Belong?

If none of the above is your situation, congratulations, you're standing in record territory:

* **DTOs**, the obvious one.

* **Spring configuration properties.** Immutable, bound once, never touched again. Dream scenario.

* **Simple named tuples**, for when you'd otherwise return a `Pair<String, Integer>` and make the next reader guess which is which.

* **JPA composite keys.** Since **Hibernate 6.2**, records work as `@Embeddable` types without needing a custom instantiator, which makes them a great fit for composite IDs.

And yes, you *do* get less code. `equals()`, `hashCode()` and `toString()` appear without you lifting a finger. Slap Lombok's `@Builder` and `@With` on top, and you've got a very versatile data carrier:

```java
@Builder(toBuilder = true)
@With
public record Customer(String name, String email, List<String> tags) {}

var updated = customer.withEmail("new@example.com");
```

Nice. But, as promised, that is *not* the reason to switch. If "fewer lines" were enough, you'd have switched by now.

## Now, The Actually Sexy Reasons

### 1. Immunity to deep reflection

You know that one library that wants to see the world burn and then "*just needs a quick `setAccessible(true)`*", and then quietly rewrites your fields behind your back?

Not on a record.

Reflection cannot mutate a record's fields, even with `setAccessible(true)`; `Field.set()` throws `IllegalAccessException`.

:::danger[UNCHARTED TERRITORY]

Yes, `sun.misc.Unsafe` can still go there. No, you shouldn't. Please don't.

:::

Regular classes didn't historically get this protection for their `final` fields. The JDK is only now tightening that up ([JEP 500](https://openjdk.org/jeps/500) starts with warnings), and the JEP itself notes records already had this restriction. Records were just early to the party.

So your data stays what you made it. Integrity: *respected*.

### 2. The canonical constructor is the single source of truth

Every record has a **canonical constructor**, and *every* path that creates an instance goes through it.

No exceptions, no side doors.

Calling `new`? Canonical constructor. 

JSON deserialization? Canonical constructor. 

Java serialization reading a record back in? Yep, canonical constructor.

That means one place to put your validation, and one place to enforce your rules:

```java
public record Order(String id, List<String> items) {

  public Order {
    if (id == null || id.isBlank()) {
        throw new IllegalArgumentException("id must not be blank");
    }
    
    items = items == null ? Collections.emptyList() : List.copyOf(items);
  }
}
```

Look at that second rule. Collections are *never* null and *never* mutable from outside. Strings can be forced to be non-null. You write the rule once, and nobody, not Jackson, not your colleague, not future-you on a Friday afternoon high on caffeine, can create an `Order` that breaks it.

Data safety, and not a `@NotNull` annotation that "should" be checked somewhere in sight.

### 3. Records are the poster boys of Project Amber

[Project Amber](https://openjdk.org/projects/amber/) exists to make Java more enjoyable to write, and records are its golden children.

They were already enjoying a flexible constructor body (statements before the `this(...)`/`super(...)` call, effectively) back when ordinary classes had to sit on the sidelines. Normal classes only got something similar in Java 25 through [JEP 513](https://openjdk.org/jeps/513) (and with its, some of the restrictions lifted for record custom constructors).

And then there's pattern matching, where records really get to flex. These are already in the language today (finalized in Java 21):

```java
// instanceof
if (obj instanceof Point(var x, var y)) {
    System.out.println(x + ", " + y);
}

// switch
String where = switch (shape) {
    case Point(var x, var y) -> "point at " + x + "," + y;
    case Circle(Point(var x, var y), var r) -> "circle at " + x + "," + y;
    default -> "somewhere";
};
```

:::danger[BEWARE THE SIDE EFFECTS!]

This type of record data deconstruction invokes the accessors (something like `x()` or `y()`). If you write your own overriding accessors that do side effects, those things will happen, too!

In normal cases, accessors are cheap to invoke, until they aren't. Be careful or just use the good old non-deconstruction way.

:::

And then the stuff that's still on the whiteboard. A fair warning: **none of this is shipped, or even in preview.** It lives in a draft JEP ([8357464](https://openjdk.org/jeps/8357464)), so treat it as "possible future," not "use it on Monday":

```java
// record patterns in a for loop (it was actually in an early preview,
// got pulled before Java 21 shipped, and might come back)
for (Point(var x, var y) : points) { ... }

// deconstruction assignment: use x and y right away,
// instead of calling p.x() and p.y() everywhere
Point(var x, var y) = value();
```

The point isn't the exact syntax. The point is that when Java adds new ways to take data apart, **records are always the first ones invited**.

So when you use records, you're not just cutting boilerplate. You're moving in early to the neighborhood where all the future amenities are going to be built.

## "But What About All Those `withX()` Copies? Isn't that Slow?"

Fair question. If you use the wither pattern to make new records from old ones (those short-lived "transitional" objects), you *are* creating more objects. But don't lose sleep over it. Records are inherently immutable, and that makes life easier for the JVM: the JIT can trust a record's `final` fields and optimize accordingly, and short-lived objects that never escape a method are prime candidates for escape analysis to remove entirely. Normal classes can get some of those benefits too, but it's situational. With records, it's the default.

(As always with performance: measure before you panic. The JVM is smarter than your gut feeling.)

If you don't like chaining `.withX()`, you can use `.toBuilder()` pattern by setting `@Builder(toBuilder = true)`.

## So, A Chart to Put Those LinkedIn Posts in Their Place

| Situation | Record? | Why |
|---|---|---|
| DTO / API payload | ✅ Yes | Immutable data carrier, validated in one place |
| Spring `@ConfigurationProperties` | ✅ Yes | Bind once, never touch again |
| Simple named tuple | ✅ Yes | Beats `Pair<A, B>` and guessing |
| JPA composite key (Hibernate 6.2+) | ✅ Yes | Works as `@Embeddable` out of the box |
| JPA entity | ❌ No | Needs no-arg constructor and mutable fields |
| Service / stateless business logic | ❌ No | It's behavior, not data |
| Genuinely mutable state | ❌ No | Fighting the tool, and most of the time not worth the effort |
| Lazy-computed fields (hello, `String.hash`) | ❌ No | Records are all-final, all-eager |
| Needs to `extends` a class | ❌ No | Slot taken by `java.lang.Record` |
| LinkedIn said so | 🤷 | Not a reason. Some posts are genuinely gold, so be critical when reading them |

## The Verdict

Records aren't magical, and they're not the new norm because some guy with a bookshelf said so. They're worth it because they give you:

* **immutability you can't reflect your way around**;

* a **constructor you can't bypass**;

* and a **front-row seat to where Java is headed**.

The "fewer lines of code" thing is just a nice bonus.

So stop scrolling LinkedIn. Open your IDE, pick a DTO, turn it into a record, and see for yourself.

Or don't, and print the chart above instead. Either way, the next time someone posts "*records are the new norm, agree?*", you'll know exactly why they're right, and exactly where they're wrong.