from django.db import migrations


def _alter_column_defaults(schema_editor, statements):
    if schema_editor.connection.vendor != 'postgresql':
        return

    table_name = 'resumes_resume'
    quote_name = schema_editor.quote_name

    with schema_editor.connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND table_name = %s
            """,
            [table_name],
        )
        columns = {row[0] for row in cursor.fetchall()}

        for column_name, statement in statements.items():
            if column_name in columns:
                cursor.execute(
                    f'ALTER TABLE {quote_name(table_name)} '
                    f'ALTER COLUMN {quote_name(column_name)} {statement}'
                )


def set_resume_column_defaults(apps, schema_editor):
    _alter_column_defaults(
        schema_editor,
        {
            'processing_error': "SET DEFAULT ''",
            'processing_status': "SET DEFAULT 'completed'",
            'set_as_primary_when_ready': 'SET DEFAULT FALSE',
        },
    )


def remove_resume_column_defaults(apps, schema_editor):
    _alter_column_defaults(
        schema_editor,
        {
            'processing_error': 'DROP DEFAULT',
            'processing_status': 'DROP DEFAULT',
            'set_as_primary_when_ready': 'DROP DEFAULT',
        },
    )


class Migration(migrations.Migration):

    dependencies = [
        ('resumes', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(
            set_resume_column_defaults,
            remove_resume_column_defaults,
        ),
    ]
