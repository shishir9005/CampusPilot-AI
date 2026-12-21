# Use PyMySQL as drop-in MySQLdb driver for Django 5 on Windows / Linux
try:
    import pymysql

    pymysql.install_as_MySQLdb()
except ImportError:
    pass
