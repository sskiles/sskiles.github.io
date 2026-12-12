---
layout: post
author: Shane Skiles
title: "C# Functional Sum Types"
tags: [c#, functional programming, error handling, fine-tuning, flow control]
---

Earlier this year, I wrote a post about a 
[C# Result Type](2026-08-07-csharp-result-type.md) 
that I usually end up creating when I don't want to throw exceptions or handle errors explicitly.
I've mentioned `Result` types in a few other posts, 
but I think we may finally have a good foundation to build them on in C# 15/.NET 11.
That foundation is the new `Union` type, which is a discriminated union type that can hold multiple types.

In a simple example, you can have a `public union Pet(Dog, Cat, Bird);` that can be 
either a `Dog` or a `Cat` or a (you guessed it) `Bird` - 
without having to create a base class or interface for them to inherit from. 
For the base `union` type, the compiler knows the types available so when pattern matching, 
it can ensure that all cases are handled.
This lets you avoid a discard arm `_ => ...` in your pattern matching, to pick up any unhandled cases.
Being able to have exhaustive pattern matching is always a nice to have 
because it allows you to think about and handle all cases, and if a new case is added, 
the compiler will let you know that you need to handle it. 

In our example for a `Result` type, we want to have a union of type `T` and `Error` 
that can be either a `T` or an `Error`.
Another common type in functional programming is an `Option` type, which can be either a `None` or a `T` 
(`None` is the absence of a value or `null` in C#).
These are both examples of sum types commonly used in functional programming languages like F#, Haskell, etc.
In their simplest form, they can be defined like this:

```csharp
public sealed record Error(...define your error...);
public union Result<T>(T, Error);

public sealed record None;
public union Option<T>(None, T);
```
This allows us to perform our pattern matching on the `Result` and `Option` types.
One of the drawbacks of this compiler generated `union` type is that the `Value` it holds
is an `object` type. It gets boxed and unboxed when you access it, which is not ideal for performance.
Since we are only going to have two types in our `Result` and `Option` types, 
we can create a more performant version of them using some tricks from our previous work.

```csharp
[Union]
[SkipLocalsInit]
public readonly record struct Result<T> : IUnion
{
    private readonly T _value = default!;
    private readonly Error? _error = default;

    public Result(T value)
    {
        HasValue = true;
        _value = value;
    }

    public Result(Error error)
    {
        HasValue = false;
        _error = error;
    }

    public bool HasValue { get; }

    [Obsolete("Required by IUnion. Boxes value types; use Match, TryGetValue, or Deconstruct instead.")]
    public object? Value => HasValue ? _value : _error;

    public bool TryGetValue([MaybeNullWhen(false)] out T value)
    {
        value = _value;
        return HasValue;
    }

    public bool TryGetValue([MaybeNullWhen(false)] out Error error)
    {
        error = _error.GetValueOrDefault();
        return !HasValue;
    }

    public static implicit operator Result<T>(T value) => new(value);

    public static implicit operator Result<T>(Error error) => new(error);

    public static implicit operator Result<T>(Exception exception) => new(exception);

    public TResult Match<TResult>(Func<T, TResult> ok, Func<Error, TResult> err) =>
        HasValue ? ok(_value) : err(_error.GetValueOrDefault());

    public Result<TResult> Map<TResult>(Func<T, TResult> mapper) =>
        HasValue ? new Result<TResult>(mapper(_value)) : new Result<TResult>(_error.GetValueOrDefault());

    public Result<TResult> Bind<TResult>(Func<T, Result<TResult>> binder) =>
        HasValue ? binder(_value) : new Result<TResult>(_error.GetValueOrDefault());

    public void Deconstruct(out bool hasValue, out T value, out Error? error)
    {
        hasValue = HasValue;
        value = _value;
        error = _error;
    }
}
```
This includes the implicit constructors, 
the `Match` method to handle both success and failure cases in a single expression
(although being able to pattern match with `switch` on the `union` type defeats the purpose),
a `Map` method to transform the value if it is present, and deconstruction amongst other things.
The usage is similar to the previous `Result` type, just in a more native package.
Since this will probably be the most native option for sum types going forward, 
I will be using this as the base for my `Result` and `Option` types going forward.

Here is the `Option` type, which is similar to the `Result` type, 
but has a `None` type instead of an `Error` type.
```csharp
[Union]
[SkipLocalsInit]
public readonly record struct Option<T> : IUnion
{
    private readonly T _value = default!;

    public Option(T value)
    {
        HasValue = true;
        _value = value;
    }

    public Option(None none)
    {
        HasValue = false;
    }

    public bool HasValue { get; }

    [Obsolete("Required by IUnion. Boxes value types; use Match, TryGetValue, or Deconstruct instead.")]
    public object? Value => HasValue ? _value : None.Value;

    public bool TryGetValue([MaybeNullWhen(false)] out T value)
    {
        value = _value;
        return HasValue;
    }

    public bool TryGetValue([MaybeNullWhen(false)] out None none)
    {
        none = None.Value;
        return !HasValue;
    }

    public static implicit operator Option<T>(T value) => new(value);

    public static implicit operator Option<T>(None none) => new(none);

    public TResult Match<TResult>(Func<T, TResult> some, Func<TResult> none) =>
        HasValue ? some(_value) : none();

    public Option<TResult> Map<TResult>(Func<T, TResult> mapper) =>
        HasValue ? new Option<TResult>(mapper(_value)) : new Option<TResult>(None.Value);

    public Option<TResult> Bind<TResult>(Func<T, Option<TResult>> binder) =>
        HasValue ? binder(_value) : new Option<TResult>(None.Value);

    public void Deconstruct(out bool hasValue, out T value)
    {
        hasValue = HasValue;
        value = _value;
    }
}
```
Ah, yes, the `None` and `Unit` types:
```csharp
public readonly record struct Unit
{
    public static readonly Unit Value = default;
}

public readonly record struct None
{
    public static readonly None Value = default;
}
```
While they are trivial and could be combined, 
these are the standard names used in functional programming 
to represent the absence of a value. 
`None` represents the absence of a value or `null` in our cases. 
`Unit` is used in the `Result` type for methods that don't return a value or `void` for the signature.

`None` is a wonderful concept to replace nulls in code, because you can treat it as a regular value.
You don't need to treat it as a special case.
You know `1 == null` is not true, but is it false, null, or an error?
Is `null == null` true, or null, or an error?
With `None == None`, there is no guesswork.

The case for `Unit` is a bit different, because it is used to represent the absence of a value 
in a method that has a `void` return type.
If a method has a `void` return type, it is not possible to return a `Result` type from it.
Instead of returning `void`, you can return a `Result<Unit, Error>` type. 
Without being able to return a `Result` type, you would have to `try/catch` any error that might occur.

And the `Error` type:
```csharp
public readonly record struct Error
{
    public Error(string message)
    {
        Message = message;
    }

    public Error(Exception exception)
    {
        Message = exception.Message;
        Exception = exception;
    }

    public string Message { get; }

    public Exception? Exception { get; }

    public static implicit operator Error(Exception exception) => new(exception);
}
```
This is a simple error type that can be used to represent an error in the `Result` type.
The implicit operator allows you to simply return any `Exception` that is caught;
no special formatting is needed, and it will be converted to an `Error` type automatically.
In this example, you could return `new Error("Shouldn't happen!")` or somesuch.
The `Error` type is a simple wrapper around whatever error information you want to return.
You could return an `Enum` for processing. This is just a simple example of what you could do.

The only real tweak you may not be familiar with is the `[SkipLocalsInit]` attribute.
That just tells the compiler to not bother initializing all local variables since we set them explicitly.
It does need `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` set in the project file 
and can be omitted if you don't want to use it. 
It is a small performance improvement, but not required.

I haven't had a chance to play with these new types much so far.
I will probably be using them in a few more posts, so I will be able to refine them 
and their best (most common sense) usage as I go along.
They are very much a work in progress, but this is a good starting place. 

Have fun and don't return `null` :)

- Shane