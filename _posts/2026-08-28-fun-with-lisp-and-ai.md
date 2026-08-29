---
layout: post
author: Shane Skiles
title: "Fun with Lisp and AI"
tags: [ai, llm, lisp, harness, agent]
---

I have been playing around with different LLM/AI agents/harnesses for quite a while. 
I have settled down with [Pi](https://pi.dev) for the most part, 
but I've had the thought of building my own every now and then.
Nothing to compete with existing solutions, just something fun to scratch an itch.

One problem I had was not being able to decide on a language.
I didn't want to use anything with tons of built-in libraries.
Trying to figure out how to do something when 
`LibLLM.Ask("what's the capitol of France")` already exists is no fun.
Then I ran across an ad for [Allegro Common Lisp](https://franz.com/products/allegro-common-lisp/) while researching something unrelated.
I couldn't remember the last time I thought about Lisp and AI.
I hadn't thought about Lisp in forever.

It seems like Lisp was always considered the "language of AI". 
In the 1960s-70s, if you were researching AI it seems like a given you were programming in Lisp.
At least, that was always the image I had.
Today, it is a rarity to find Lisp in AI.
While there are some aspects of modern AI where Lisp is used today, it is not a major player.
That became my new goal - build an AI harness in Lisp.

Within Lisp, there are a few major dialects (including Scheme and Clojure).
I decided on Common Lisp and the SBCL (Steel Bank Common Lisp) compiler.
Why? Common Lisp is officially an ANSI standard.
Other dialects seem more academic or come with Java overhead.
SBCL is open source/free, multi-platform, and has a few other tricks I'll cover later.

I'm not going to give you a history of Lisp or give you a sparkly overview of the language 
(although the history of the "Steel Bank" name for the SBCL is funny), 
you can find that anywhere. 
I'm just going to give you my experiences so far. 

The SBCL compiler is a nice entry point to Lisp, you can run it directly and get dropped into a REPL, 
just like Python.
This gives you a chance to get `(print "Hello, world!")` out of your system.
I don't plan on going in to any code here, but... yes, the parens can get out of hand.
Jokes about programs ending with `))))))))` hit a bit differently after a while.
The REPL is like most; it lets you create/set/inspect variables,
load files, create/execute functions and so on.

I did use another harness to get a jump start on writing this one, which I have named Reflex for now.
The first thing written was simply calling an LLM API endpoint and getting a response. 
Good start, but difficult to use without any context.
Next step, build a list of prompts/replies as history with new prompts.
Now we are getting decent responses. 
You could actually carry on a conversation from the REPL using
`(askllm "What is the capitol of France?")` and keep context, all while only utilizing an HTTP library.

My first thought for the next step was going to be 
starting on tools (reading, writing, editing files).
BUT (yes, big but), I was lazy and thought "I'm tired of writing parens while testing", 
so I came up with the idea of a program that would prompt you at the REPL 
and automatically send that to the LLM—unless you typed in something Lispy `(...)`, 
in which case it would evaluate/execute the input.
That became the interface. 
I hadn't even considered the interface yet, 
let alone actually executing backend code from it.

Then, that made me realize that since everything was IN THE REPL, 
a tool call could evaluate/execute code IN THE REPL.
The LLM itself could execute code directly in the harness.
Not a plugin to add functionality, it could manipulate the harness itself.
After playing around with the sheer novelty of that concept and getting it working,
I realized I actually needed to write the file manipulation tool calls 
so it could write things to files, instead of just memory.

One of the other tricks about the SBCL, is that it doesn't interpret commands from the REPL,
it passes it to the compiler and executes it.
Another interesting trick is that you can save the core of the REPL - 
the code in memory and all variables/state.
The pièce de résistance of this save file?
It is executable and includes SBCL itself.
Once you save the state of the harness once, you don't need SBCL anymore.
The save file is the harness executable, then you or the LLM can still modify it.

While it is possible to directly update functions in memory,
I tend to write them to file first then load them into memory.
That way I can fall back to a previous version of a function/module if needed.
I use local/free models for personal projects so the generated code can be sketchy at times.
There's not a lot of Lisp code floating around on the internet to draw from.

It now has a complete tool set for file manipulation and shell commands 
in addition to the Lisp functionality. 
I have rewritten the architecture a few times, learning more each time.
I have gotten Sqlite database functionality working, but I don't have a real need for it.
I plan on rewriting that functionality store the database in memory 
and persist it as a Lisp byte array, that way the database would 
be in the executable itself instead of a separate file.

I plan on another rewrite before I add much more functionality.
I think I probably have some dead code floating around.
After that, the next bit of functionality I plan on adding is 
a function to automatically convert the context to "caveman" to save space.
I currently have an auto-trim to keep the context window below 80%.
That's the great thing about the REPL, you can just try things out.
The context is a variable - make another copy, change it, test it, delete it, restore it.

I plan on getting it to the point it is my daily harness, but whenever I use it now,
I get more focused on improving it than my original task.
I think I'll eventually get there.
For now, it's a fun little project. Very zen-like.
Meta in the self-referential, higher-order abstraction kind of way.

...Until it makes a typo and lobotomizes itself.
Then you can drop into the REPL and talk Lisp with the AI and feel like an astronaut.

-Shane




