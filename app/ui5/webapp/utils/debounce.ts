export default function debounce<T extends (...args: any[]) => void>(func: T, wait: number): T {
    let timeout: number | undefined;

    return function (this: any, ...args: Parameters<T>) {
        const context = this;

        if (timeout !== undefined) {
            clearTimeout(timeout);
        }

        timeout = window.setTimeout(() => {
            func.apply(context, args);
        }, wait);
    } as T;
}
 