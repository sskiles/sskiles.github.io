---
layout: post
author: Shane Skiles
title: "C# Result Type"
tags: [c#, functional programming, error handling, fine-tuning, flow control]
---

I always find myself writing a `Result` type in C# when I don't want to throw exceptions or handle errors explicitly. 
It is relatively easy to find examples online, but I usually end up having to tweak them to my liking.
Here is an example implementation of a `Result` type that I usually end up creating.
It's nice, simple way to return either a successful result or an error from a method without throwing exceptions.
```csharp
public readonly record struct Result<TValue, TError>
{
    public TValue? Value { get; }
    public TError? Error { get; }
    public bool IsSuccess { get; }
    public bool IsFailure => !IsSuccess;

    private Result(TValue value)
    {
        Value = value;
        Error = default;
        IsSuccess = true;
    }

    private Result(TError error)
    {
        Value = default;
        Error = error;
        IsSuccess = false;
    }

    public static implicit operator Result<TValue, TError>(TValue value) => new(value);
    public static implicit operator Result<TValue, TError>(TError error) => new(error);
    
    public TResult Match<TResult>(Func<TValue, TResult> onSuccess, Func<TError, TResult> onFailure)
        => IsSuccess ? onSuccess(Value!) : onFailure(Error!);
}
```

This is different from many examples online, because 

A) It only has implicit constructors, no normal public constructors.
I do this because I hate people seeing this for the first time and using 
`return new Result<List<MyType>>, Exception>(value)` instead of just `return value` or `return error`.

and 

B) It has a `Match` method that allows you to handle both success and failure cases in a single expression.
This method allows for a more functional programming style, 
where you can pattern match on the result and handle success and failure cases explicitly.
It looks like this in practice:
```csharp
Console.WriteLine(result.Match(
    success => "The operation was successful.",
    failure => $"Failure: {failure.Message}"
));
``` 
But, since the arguments are functions, you can get creative with what you do in the success and failure cases.
It is also nice and returns simple IsSuccess and IsFailure properties to check the result without having to pattern match,
then you just access the Value or Error properties directly.

Speaking of errors, if something in the method does throw an exception, 
we can catch it and return it as the error type. 
Then the caller can handle it without having to deal with exceptions.

Errors can also be tricky if you need to return a `Task<Result<TValue, TError>>` from an non-async method.
That will usually end up looking like `return Task.FromException<Result<TValue, Exception>>(new Exception());`
which is not ideal.

Another tricky part is returning a `Result` from a method that returns `void`. 
In functional languages like F#, Haskell, etc., 
there is a `unit` type that is used for methods that don't return anything.
We can accomplish this by creating a `Unit` type struct and using that as the `TValue` type for the `Result`.
```csharp
public readonly record struct Unit
{
    public static readonly Unit Default = default;
}
```
...it looks lonely doesn't it? In practice, you would use it like this:
```csharp
public static Result<Unit, Exception> MyFunc()
{
    ...
    return Unit.Default;
}
```

That is a nice, quick C# Result Type 101.

I just realized, I never covered the "Why" of this.
The `Result` type allows you to write methods that return an object, which contains either an actual value or an error.
This is a more elegant way to handle errors than throwing exceptions - and throwing exceptions is expensive and slow.

The `Result` is defined as a `readonly record struct` -
a trifecta of performance, safety, and convenience.
The `readonly` gives us immutability,
`record` gives us value equality, 
and `struct` gives us a value type that is allocated on the stack 
(even if it is a pointer to the heap).
All of this results in no GC/heap allocations, no defensive copying, fast equality, and thread safety for the `Result`.

The `Result` type, may seem odd at first. 
But, once you get used to it, it does really grow on you.
It is not a replacement for exceptions and error handling, 
but it is a nice, clean way to fail gracefully and actively handle errors without throwing exceptions.
It also forces you to handle results explicitly, whether they are successful or not.

If you ever need to implement a simple `Result` type, 
hopefully this gives you a good starting point and you can tweaking it to your liking.

- Shane