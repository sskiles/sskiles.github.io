---
layout: post
author: Shane Skiles
title: "AsList()... and other thoughts"
tags: [c#, performance, tuning, optimization, types]
---

I was working on a project recently and didn't have an `AsList()` extension method available. 
No big deal, it's easy enough to implement, just remember to check for null.

```csharp
    public static List<T> AsList<T>(this IEnumerable<T> source)
        => (source == null || source is List<T>) ? (List<T>)source : source.ToList();
```

What does that accomplish you ask? 
It gives you a way to get a `List<T>` from an `IEnumerable<T>` 
without creating a new list if the source is already a list.
A lot of times, methods return an `IEnumerable<T>` as the least common denominator for a result type.
It's a good practice, it's readonly, and it allows for deferred execution.
The deferred execution is a double-edged sword though, because it can lead to 
multiple enumerations of the same data if you're not careful.
That is one of the reasons we would want to convert the `IEnumerable<T>` to a `List<T>`, 
to avoid multiple enumerations of the same data.

Something you may not think about is that the `IEnumerable<T>` might already be a `List<T>`
before it is returned from the method. 
This is what the `AsList()` method checks for, and just returns the list if it is one.
This avoids the memory allocation of creating a new list and copying the data over, 
which is what `ToList()` does.
Here is a quick benchmark displaying the difference between `ToList()` and `AsList()`
on an `IEnumerable<T>` that is already a `List<T>` 
containing an 20 objects with 3 string properties:

```csharp 
| Method | Mean      | Error      | StdDev     | Gen0   | Allocated |
|------- |----------:|-----------:|-----------:|-------:|----------:|
| ToList | 73.901 ns | 69.1505 ns | 17.9582 ns | 0.0200 |     216 B |
| AsList |  3.998 ns |  0.5712 ns |  0.0884 ns |      - |         - |
```

This is a significant difference. 
Worst case, the `IEnumerable<T>` is not backed by a `List<T>` and we have to create a new list.
In that case, you would see the same performance as `ToList()`.
Common methods that return an `IEnumerable<T>` that is already a `List<T>` 
include many ORM's (including Dapper) query methods.

In my case, I was working with internal methods that returned `IEnumerable<T>` 
and I knew many of them were already `List<T>` behind the scenes.
This made it an easy call to just go ahead and use `AsList()` without giving it a second thought.
Small performance wins like this add up over time, in high throughput scenarios,
and in low throughput scenarios.
If you can avoid unnecessary memory allocations, and wasting time copying data, do it.

Things like this are easy to implement, do not affect the readability of your code, 
and can make a huge difference in performance.

Cloudflare recently (September 2026) published a 
[post](https://blog.cloudflare.com/dns-cache-memory-optimization-1111/)
about how they were able to save absurd amounts of memory by making small changes 
to their code and data structures. 
Some of those changes were as simple as making some fields readonly types.

Remember, you don't need to implement bit shifting hacks to save memory and get better performance.
Small changes can make big differences.

- Shane