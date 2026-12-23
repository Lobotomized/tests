import asyncio
import inspect
import io
import json
import sys
import traceback

from pyodide.code import eval_code_async

FILE = "solution.py"


class Stream(io.TextIOBase):
    def __init__(self, name, log):
        self.name = name
        self.log = log

    def writable(self):
        return True

    def write(self, text):
        self.log(self.name, text)
        return len(text)


def only_solution_frames(report):
    """Drops the lines of a traceback that point into this file or Pyodide."""
    if report is None:
        return
    report.stack = traceback.StackSummary.from_list(
        [frame for frame in report.stack if frame.filename == FILE]
    )
    only_solution_frames(report.__cause__)
    only_solution_frames(report.__context__)


def full_report(error):
    report = traceback.TracebackException.from_exception(error)
    only_solution_frames(report)
    return "".join(report.format()).strip()


def short_report(error):
    report = traceback.TracebackException.from_exception(error)
    lines = [frame.lineno for frame in report.stack if frame.filename == FILE]
    text = "".join(report.format_exception_only()).strip()
    return f"{text} (line {lines[-1]})" if lines else text


async def evaluate(expression, scope):
    value = eval(compile(expression.strip(), "<test>", "eval"), scope)
    return await value if inspect.isawaitable(value) else value


async def run_test(test, scope):
    try:
        actual = await evaluate(test["call"], scope)
        # Written down now, because evaluating the expected value could change it.
        result = {"actual": repr(actual)}
        if test["expected"].strip():
            expected = await evaluate(test["expected"], scope)
            result["expected"] = repr(expected)
            result["passed"] = bool(actual == expected)
        return result
    except BaseException as error:
        return {"passed": False, "error": short_report(error)}


async def finish_tasks():
    """Waits for tasks the solution started but did not await."""
    while tasks := asyncio.all_tasks() - {asyncio.current_task()}:
        for outcome in await asyncio.gather(*tasks, return_exceptions=True):
            if isinstance(outcome, BaseException):
                print(full_report(outcome), file=sys.stderr)


async def run(code, tests, log, on_result):
    """Returns the error that stopped the solution, or an empty string."""
    sys.stdout = Stream("out", log)
    sys.stderr = Stream("err", log)
    scope = {"__name__": "__main__"}
    try:
        await eval_code_async(code, scope, filename=FILE)
    except BaseException as error:
        return full_report(error)
    for index, test in enumerate(json.loads(tests)):
        on_result(index, json.dumps(await run_test(test, scope)))
    await finish_tasks()
    return ""
