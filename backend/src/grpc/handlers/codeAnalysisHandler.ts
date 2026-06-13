import * as grpc from "@grpc/grpc-js";

export interface AnalyzeCodeRequest {
    snippet_id: string;
    file_path: string;
    code_content: string;
    language: string;
}

export interface Issue {
    serverity: string;
    line_number: number;
    message: string;
    suggestion: string;
}

export interface AnalyzeCodeResponse {
    snippet_id: string;
    status: string;
    analysis_result: string;
    issues: Issue[];
}

export interface StreamAnalysisProgressRequest {
    review_id: string;
}

export interface AnalysisProgress {
    review_id: string;
    status: string;
    percentage_complete: number;
    current_step: string;
}

export interface BatchAnalyzeCodeRequest {
    snippets: AnalyzeCodeRequest[]
}

export interface BatchAnalyzeCodeResponse {
    results: AnalyzeCodeResponse[]
}

export const codeAnalysisHandler = {
    AnalyzeCode: (
        call: grpc.ServerUnaryCall<AnalyzeCodeRequest, AnalyzeCodeResponse>,
        callback: grpc.sendUnaryData<AnalyzeCodeResponse>
    ) => {
        try {
            const { snippet_id, file_path, language } = call.request;
            console.log(`[gRPC Server] Analyzing ${language} code for snippet ${snippet_id} in ${file_path}`);

            const response: AnalyzeCodeResponse = {
                snippet_id,
                status: 'COMPLETED',
                analysis_result: 'Mock analysis: code appears mostly fine but has style suggestions.',
                issues: [
                    {
                        serverity: 'LOW',
                        line_number: 1,
                        message: 'Consider adding a file header comment.',
                        suggestion: '// Author ...'
                    }
                ]
            };

            callback(null, response);
        } catch (error) {
            console.error(error);
            callback({
                code: grpc.status.INTERNAL,
                details: 'Internal error during code analysis'
            }, null)
        }
    },
    StreamAnalysisProgress: (
        call: grpc.ServerWritableStream<StreamAnalysisProgressRequest, AnalysisProgress>
    ) => {
        const { review_id } = call.request;
        console.log(`[gRPC Server] Starting progress stream for review ${review_id}`);

        let progress = 0;
        const interval = setInterval(() => {
            progress += 25;

            const progressUpdate: AnalysisProgress = {
                review_id,
                status: progress < 100 ? 'ANALYZING' : 'COMPLETED',
                percentage_complete: progress,
                current_step: `Processing step ${progress / 25} of 4`
            };

            call.write(progressUpdate)

            if (progress >= 100) {
                clearInterval(interval);
                call.end()
            }
        }, 1000);

        call.on('cancelled', () => {
            console.log(`[gRPC Server] Client cancelled stream for review ${review_id}`);
            clearInterval(interval);
        });
    },

    BatchAnalyzeCode: (
        call: grpc.ServerUnaryCall<BatchAnalyzeCodeRequest, BatchAnalyzeCodeResponse>,
        callback: grpc.sendUnaryData<BatchAnalyzeCodeResponse>
    ) => {
        const { snippets } = call.request;
        const results: AnalyzeCodeResponse[] = snippets.map(snippet => ({
            snippet_id: snippet.snippet_id,
            status: 'COMPLETED',
            analysis_result: 'Batch completed',
            issues: []
        }));

        callback(null, { results });
    }
}