export const topics: Record<string, string> = {
    jsAsync: 'Asynchronicity in Javascript',
    jsInheritance: 'Javascript Inheritance',
    jsThis: 'Javascript "this" keyword',
    jsScope: 'Javascript Scope, Closures and Hoisting',
    jsExpressions: 'Javascript Expressions',
    jsMaster: 'Master Javascript',
    jsMixed: 'Random questions from all of JS',
    reactTest: 'React Order of Execution'
}

/** Topics that are switched off for visitors. Their questions stay in the code. */
export const hiddenTopics = new Set(['reactTest']);
