// inquirer 8 ships no types; only the list prompt `PromptService.choose` uses is declared.
declare module 'inquirer' {
  interface ListQuestion { type: 'list'; name: string; message: string; choices: { name: string; value: unknown }[]; pageSize?: number; loop?: boolean }
  const inquirer: { prompt: <T>(questions: ListQuestion[]) => Promise<T> };
  export default inquirer;
}
