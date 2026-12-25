// Human-reviewed content. Versions and Tower compatibility come from the release inventory.
const translations = [
  ['Object Storage','对象存储','オブジェクトストレージ','Stockage objet','Objektspeicher','Объектное хранилище'],
  ['Storage','存储','ストレージ','Stockage','Speicher','Хранилище'],
  ['Run RustFS in a test cluster.','在测试集群中运行 RustFS。','テストクラスタで RustFS を実行します。','Exécutez RustFS sur un cluster de test.','RustFS in einem Testcluster ausführen.','Запускайте RustFS в тестовом кластере.'],
  ['Choose one or several nodes.','选择单节点或多节点部署。','単一または複数のノードを選択します。','Choisissez un ou plusieurs nœuds.','Einen oder mehrere Knoten auswählen.','Выберите один или несколько узлов.'],
  ['Configure the service network.','配置服务网络。','サービスネットワークを設定します。','Configurez le réseau de service.','Dienstnetz konfigurieren.','Настройте сервисную сеть.'],
  ['Manage storage VMs on SMTX OS.','管理 SMTX OS 上的存储虚拟机。','SMTX OS のストレージ VM を管理します。','Gérez les VM de stockage sous SMTX OS.','Speicher-VMs auf SMTX OS verwalten.','Управляйте ВМ хранилища в SMTX OS.'],
  ['Check the VA template and RustFS package.','检查 VA 模板和 RustFS 业务包。','VA テンプレートと RustFS パッケージを確認します。','Vérifiez le modèle VA et le paquet RustFS.','VA-Vorlage und RustFS-Paket prüfen.','Проверьте шаблон VA и пакет RustFS.'],
  ['Open Object Storage under Storage.','在存储菜单中打开对象存储。','ストレージからオブジェクトストレージを開きます。','Ouvrez Stockage objet dans Stockage.','Objektspeicher unter Speicher öffnen.','Откройте объектное хранилище в разделе хранилищ.'],
  ['Review the disks and addresses before deployment.','部署前核对磁盘和地址。','展開前にディスクとアドレスを確認します。','Vérifiez les disques et adresses avant le déploiement.','Vor der Bereitstellung Datenträger und Adressen prüfen.','Перед развёртыванием проверьте диски и адреса.'],
  ['For testing only. Never store the only copy of your data here.','仅供测试。请勿存放数据的唯一副本。','テスト専用です。唯一のコピーを保存しないでください。','Réservé aux tests. N’y stockez jamais votre seule copie.','Nur für Tests. Nie die einzige Datenkopie hier speichern.','Только для тестов. Не храните здесь единственную копию данных.'],
  ['SMTX Nested Lab Toolbox','SMTX 嵌套实验工具箱','SMTX ネスト環境ツール','Outils de labo imbriqué SMTX','SMTX-Laborwerkzeuge','Инструменты лаборатории SMTX'],
  ['Lab tools','实验工具','ラボツール','Outils de labo','Laborwerkzeuge','Лаборатория'],
  ['Simulate BMCs and manage nested virtualization.','模拟 BMC 并管理嵌套虚拟化。','BMC を模擬し、ネスト仮想化を管理します。','Simulez des BMC et gérez la virtualisation imbriquée.','BMCs simulieren und verschachtelte Virtualisierung verwalten.','Моделируйте BMC и управляйте вложенной виртуализацией.'],
  ['Run simulated BMCs in a VM.','在虚拟机中运行模拟 BMC。','VM で BMC を模擬します。','Simulez des BMC dans une VM.','BMCs in einer VM simulieren.','Запускайте эмуляторы BMC в ВМ.'],
  ['Model hardware faults.','模拟硬件故障。','ハードウェア障害を模擬します。','Simulez des pannes matérielles.','Hardwarefehler simulieren.','Моделируйте сбои оборудования.'],
  ['Check nested virtualization over SSH.','通过 SSH 检查嵌套虚拟化。','SSH でネスト仮想化を確認します。','Vérifiez la virtualisation imbriquée via SSH.','Verschachtelte Virtualisierung über SSH prüfen.','Проверьте вложенную виртуализацию по SSH.'],
  ['Select an isolated lab cluster.','选择隔离的实验集群。','隔離したラボクラスタを選択します。','Sélectionnez un cluster de test isolé.','Isolierten Laborcluster auswählen.','Выберите изолированный тестовый кластер.'],
  ['For BMC simulation, deploy the simulator VM.','模拟 BMC 时，先部署模拟器虚拟机。','BMC の模擬にはシミュレータ VM を展開します。','Pour simuler les BMC, déployez la VM du simulateur.','Für die BMC-Simulation die Simulator-VM bereitstellen.','Для эмуляции BMC разверните ВМ симулятора.'],
  ['For nested virtualization, authorize the host in SSH Channel.','使用嵌套虚拟化时，在 SSH 通道中授权目标主机。','ネスト仮想化には SSH チャネルでホストを許可します。','Pour la virtualisation imbriquée, autorisez l’hôte dans le canal SSH.','Für verschachtelte Virtualisierung den Host im SSH-Kanal freigeben.','Для вложенной виртуализации разрешите доступ к узлу в канале SSH.'],
  ['Verify host identity before changing IPMI settings.','修改 IPMI 设置前核对主机身份。','IPMI 設定の変更前にホストを確認してください。','Vérifiez l’identité de l’hôte avant de modifier IPMI.','Vor IPMI-Änderungen die Hostidentität prüfen.','Перед изменением IPMI проверьте идентичность узла.'],
  ['Security Policy Converter','安全策略转换','セキュリティポリシー変換','Conversion de règles de sécurité','Sicherheitsrichtlinien konvertieren','Преобразование политик безопасности'],
  ['Policy review','策略审查','ポリシー確認','Révision des règles','Richtlinienprüfung','Проверка политик'],
  ['Draft policies from recorded traffic.','根据流量记录生成策略草稿。','通信記録からポリシー案を作成します。','Préparez des règles à partir du trafic enregistré.','Richtlinien aus Verkehrsdaten entwerfen.','Создавайте проекты политик по записям трафика.'],
  ['Match addresses to VMs.','匹配地址与虚拟机。','アドレスと VM を照合します。','Associez les adresses aux VM.','Adressen den VMs zuordnen.','Сопоставляйте адреса с ВМ.'],
  ['Identify ambiguous records.','识别存在歧义的记录。','曖昧な記録を検出します。','Repérez les entrées ambiguës.','Mehrdeutige Einträge erkennen.','Выявляйте неоднозначные записи.'],
  ['Export a MONITOR draft.','导出 MONITOR 审查稿。','MONITOR 案を出力します。','Exportez un brouillon MONITOR.','MONITOR-Entwurf exportieren.','Экспортируйте черновик MONITOR.'],
  ['Import the VM inventory and traffic CSV.','导入虚拟机清单与流量 CSV。','VM 一覧と通信 CSV を読み込みます。','Importez l’inventaire des VM et le CSV du trafic.','VM-Inventar und Verkehrs-CSV importieren.','Импортируйте список ВМ и CSV трафика.'],
  ['Review the column mapping and resolve conflicts.','核对列映射并解决冲突。','列の対応を確認し、競合を解消します。','Vérifiez les colonnes et résolvez les conflits.','Spaltenzuordnung prüfen und Konflikte beheben.','Проверьте столбцы и устраните конфликты.'],
  ['Check the rules before exporting JSON.','导出 JSON 前核对规则。','JSON 出力前にルールを確認します。','Vérifiez les règles avant l’export JSON.','Regeln vor dem JSON-Export prüfen.','Проверьте правила перед экспортом JSON.'],
  ['For review only. Everoute cannot import this draft directly.','仅供人工复核。此草稿无法直接导入 Everoute。','確認専用です。Everoute には直接取り込めません。','Pour révision uniquement. Import direct impossible dans Everoute.','Nur zur Prüfung. Kein direkter Import in Everoute möglich.','Только для проверки. Прямой импорт в Everoute невозможен.'],
  ['CloudTower Backup','CloudTower 备份','CloudTower バックアップ','Sauvegarde CloudTower','CloudTower-Sicherung','Резервное копирование CloudTower'],
  ['Backup and recovery','备份与恢复','バックアップと復旧','Sauvegarde et restauration','Sicherung und Wiederherstellung','Копирование и восстановление'],
  ['Manage CloudTower backups from a separate VM.','通过独立虚拟机管理 CloudTower 备份。','別の VM で CloudTower のバックアップを管理します。','Gérez les sauvegardes de CloudTower sur une VM distincte.','CloudTower-Sicherungen auf einer separaten VM verwalten.','Управляйте резервными копиями CloudTower на отдельной ВМ.'],
  ['Configure a backup destination.','配置备份目标。','保存先を設定します。','Définissez la destination des sauvegardes.','Sicherungsziel konfigurieren.','Настройте место хранения копий.'],
  ['Check the exported archive.','校验导出的归档。','エクスポートしたアーカイブを検証します。','Vérifiez l’archive exportée.','Exportiertes Archiv prüfen.','Проверьте экспортированный архив.'],
  ['Access the recovery console independently of CloudTower.','在 CloudTower 不可用时访问独立恢复控制台。','CloudTower に依存せずに復旧コンソールを開けます。','Accédez à la console de restauration sans passer par CloudTower.','Wiederherstellungskonsole unabhängig von CloudTower öffnen.','Откройте консоль восстановления независимо от CloudTower.'],
  ['Use an isolated test environment.','使用隔离的测试环境。','隔離したテスト環境を使います。','Utilisez un environnement de test isolé.','Isolierte Testumgebung verwenden.','Используйте изолированную тестовую среду.'],
  ['Check access to the separate recovery VM.','确认可以独立登录恢复虚拟机。','独立した復旧用 VM へのアクセスを確認します。','Vérifiez l’accès à la VM de restauration dédiée.','Zugriff auf die separate Wiederherstellungs-VM prüfen.','Проверьте доступ к отдельной ВМ восстановления.'],
  ['Verify the destination and plan a maintenance window.','核对备份目标并安排维护窗口。','保存先を確認し、メンテナンス時間を確保します。','Vérifiez la destination et prévoyez une période de maintenance.','Ziel prüfen und Wartungsfenster planen.','Проверьте хранилище и запланируйте окно обслуживания.'],
  ['Preview only. Export pauses CloudTower services. High availability is unsupported. Recovery still needs testing.','仅供预览。导出会暂停 CloudTower 服务，不支持高可用部署。恢复流程仍待实测。','プレビュー専用です。エクスポート中は CloudTower が停止します。高可用性構成は非対応で、復旧は未検証です。','Aperçu uniquement. L’export suspend les services CloudTower. La haute disponibilité est exclue et la restauration reste à tester.','Nur Vorschau. Der Export hält CloudTower-Dienste an. Hochverfügbarkeit wird nicht unterstützt. Die Wiederherstellung ist noch ungeprüft.','Только для ознакомления. Экспорт приостанавливает службы CloudTower. Высокая доступность не поддерживается. Восстановление ещё не проверено.'],
  ['Rivia Assistant','Rivia · 小维','Rivia アシスタント','Assistant Rivia','Rivia-Assistent','Ассистент Rivia'],
  ['Operations assistant','运维助理','運用支援','Aide à l’exploitation','Betriebsassistenz','Помощь в управлении'],
  ['Ask about the current resource and track tasks.','询问当前资源的情况，跟踪任务进度。','現在のリソースについて質問し、タスクを追跡します。','Interrogez Rivia sur la ressource affichée et suivez les tâches.','Fragen zur aktuellen Ressource stellen und Aufgaben verfolgen.','Задавайте вопросы о текущем ресурсе и следите за задачами.'],
  ['Explain the selected cluster, host or VM.','解读选中的集群、主机或虚拟机。','選択中のクラスタ、ホスト、VM を説明します。','Obtenez des précisions sur le cluster, l’hôte ou la VM sélectionnés.','Informationen zum gewählten Cluster, Host oder zur VM abrufen.','Получайте сведения о выбранном кластере, узле или ВМ.'],
  ['Search product guides.','检索产品指南。','製品ガイドを検索します。','Recherchez dans les guides produit.','Produkthandbücher durchsuchen.','Ищите информацию в руководствах.'],
  ['Review progress on delegated tasks.','查看委托任务的进度。','委任したタスクの進捗を確認します。','Consultez l’avancement des tâches déléguées.','Fortschritt delegierter Aufgaben prüfen.','Отслеживайте ход порученных задач.'],
  ['Open a resource in CloudTower.','在 CloudTower 中打开资源详情页。','CloudTower でリソースを開きます。','Ouvrez une ressource dans CloudTower.','Ressource in CloudTower öffnen.','Откройте ресурс в CloudTower.'],
  ['Open Rivia and select the current resource.','打开小维，选择“当前资源”。','Rivia を開き、現在のリソースを選びます。','Ouvrez Rivia et sélectionnez la ressource actuelle.','Rivia öffnen und die aktuelle Ressource auswählen.','Откройте Rivia и выберите текущий ресурс.'],
  ['Ask a question and check the source of the answer.','提出问题，核对回答的来源。','質問して回答の情報源を確認します。','Posez une question et vérifiez la source de la réponse.','Frage stellen und Quelle der Antwort prüfen.','Задайте вопрос и проверьте источник ответа.'],
  ['Preview only. ROOT and ADMIN can use Rivia. Delegated tasks require authorization.','仅供预览。ROOT 和运维管理员（ADMIN）可使用小维。委托操作需要授权。','プレビュー専用です。Rivia は ROOT と ADMIN が使用できます。タスクの委任には承認が必要です。','Aperçu réservé aux rôles ROOT et ADMIN. Les tâches déléguées exigent une autorisation.','Vorschau für ROOT und ADMIN. Delegierte Aufgaben erfordern eine Freigabe.','Предварительная версия для ROOT и ADMIN. Порученные задачи требуют разрешения.'],
  ['Rivetin {0} targets CloudTower 4.10.0. CloudTower 4.9.0 passed offline checks only.','Rivetin {0} 适配 CloudTower 4.10.0。CloudTower 4.9.0 仅通过离线校验。','Rivetin {0} は CloudTower 4.10.0 向けです。4.9.0 はオフライン確認のみです。','Rivetin {0} cible CloudTower 4.10.0. Seuls les contrôles hors ligne ont été réalisés pour la version 4.9.0.','Rivetin {0} ist für CloudTower 4.10.0 vorgesehen. Für 4.9.0 wurden nur Offline-Prüfungen durchgeführt.','Rivetin {0} предназначен для CloudTower 4.10.0. Для 4.9.0 выполнены только автономные проверки.']
];
export function releaseMessages(code,rich=false) {
  const index=['en','zh-CN','ja','fr','de','ru'].indexOf(code);
  return Object.fromEntries(translations.filter(row=>row[0].includes('{0}')===rich).map(row=>[row[0],row[index]]));
}
function plugin(key,id,category,icon,offset) {
  const [name,enhancement,description,...items]=translations.slice(offset,offset+10).map(row=>row[0]);
  return {key,id,category,icon,name,enhancement,description,status:'Preview release',
    capabilities:items.slice(0,3),steps:items.slice(3,6),detail:items[6]};
}
export const additions=[
  plugin('object','rivetin-object-storage','infrastructure','disk',0),
  plugin('lab','rivetin-smtx-lab-toolbox','utilities','servers',10),
  plugin('policy','rivetin-security-policy-converter','management','shield',20),
  plugin('backup','rivetin-cloudtower-backup','infrastructure','lifecycle',30),
  plugin('rivia','rivetin-virtual-infrastructure-assistant','management','assistant',40)
];
