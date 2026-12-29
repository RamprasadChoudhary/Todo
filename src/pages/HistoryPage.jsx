import HistoryList from "../components/HistoryList";
import PageHeader from "../components/ui/PageHeader";

function HistoryPage({ history, onClear }) {
    return (
        <>
            <PageHeader title="History" description="Tasks you completed or deleted, newest first." />
            <HistoryList history={history} onClear={onClear} />
        </>
    )
}

export default HistoryPage
